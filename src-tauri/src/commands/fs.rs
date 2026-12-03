use std::fs;
use std::path::Path;

use ignore::WalkBuilder;
use serde::Serialize;

const MAX_READ_BYTES: u64 = 10 * 1024 * 1024; // 10 MB safety limit

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub extension: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceFileItem {
    pub name: String,
    pub path: String,
    pub relative_path: String,
}

#[tauri::command]
pub fn read_dir_entries(path: String) -> Result<Vec<FileEntry>, String> {
    let dir_path = Path::new(&path);
    let read_dir = fs::read_dir(dir_path).map_err(|e| format!("无法读取目录 {}: {}", path, e))?;

    let mut entries = Vec::new();
    for entry_res in read_dir {
        let Ok(entry) = entry_res else { continue };
        let file_name = entry.file_name().to_string_lossy().to_string();
        if file_name == ".git" {
            continue;
        }
        let full_path = entry.path();
        let is_dir = full_path.is_dir();
        let extension = if is_dir {
            None
        } else {
            full_path
                .extension()
                .map(|ext| ext.to_string_lossy().to_lowercase())
        };
        entries.push(FileEntry {
            name: file_name,
            path: full_path.to_string_lossy().to_string(),
            is_dir,
            extension,
        });
    }

    entries.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
    });

    Ok(entries)
}

#[tauri::command]
pub fn read_text_file(path: String) -> Result<String, String> {
    let file_path = Path::new(&path);
    let metadata = fs::metadata(file_path).map_err(|e| format!("无法访问文件 {}: {}", path, e))?;
    if metadata.len() > MAX_READ_BYTES {
        return Err(format!(
            "文件过大 ({:.2} MB)，暂不支持直接在编辑器打开",
            metadata.len() as f64 / (1024.0 * 1024.0)
        ));
    }

    let bytes = fs::read(file_path).map_err(|e| format!("读取文件失败: {}", e))?;
    String::from_utf8(bytes).map_err(|_| "该文件不是有效的 UTF-8 文本文件（可能是二进制文件）".to_string())
}

#[tauri::command]
pub fn write_text_file(path: String, content: String) -> Result<(), String> {
    let file_path = Path::new(&path);
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建父目录失败: {}", e))?;
    }
    fs::write(file_path, content).map_err(|e| format!("保存文件失败: {}", e))
}

#[tauri::command]
pub fn create_file(path: String) -> Result<(), String> {
    let file_path = Path::new(&path);
    if file_path.exists() {
        return Err("目标文件已存在".to_string());
    }
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建父目录失败: {}", e))?;
    }
    fs::write(file_path, "").map_err(|e| format!("创建文件失败: {}", e))
}

#[tauri::command]
pub fn create_dir(path: String) -> Result<(), String> {
    let dir_path = Path::new(&path);
    if dir_path.exists() {
        return Err("目标目录已存在".to_string());
    }
    fs::create_dir_all(dir_path).map_err(|e| format!("创建目录失败: {}", e))
}

#[tauri::command]
pub fn rename_path(old_path: String, new_path: String) -> Result<(), String> {
    if Path::new(&new_path).exists() {
        return Err("目标名称已存在".to_string());
    }
    fs::rename(&old_path, &new_path).map_err(|e| format!("重命名失败: {}", e))
}

#[tauri::command]
pub fn delete_path(path: String) -> Result<(), String> {
    let target = Path::new(&path);
    if target.is_dir() {
        fs::remove_dir_all(target).map_err(|e| format!("删除目录失败: {}", e))
    } else {
        fs::remove_file(target).map_err(|e| format!("删除文件失败: {}", e))
    }
}

#[tauri::command]
pub fn list_workspace_files(
    root: String,
    limit: Option<usize>,
) -> Result<Vec<WorkspaceFileItem>, String> {
    let max_items = limit.unwrap_or(2000);
    let root_path = Path::new(&root);
    if !root_path.exists() {
        return Err("工作区目录不存在".to_string());
    }

    let mut results = Vec::new();
    let walker = WalkBuilder::new(root_path)
        .hidden(false)
        .git_ignore(true)
        .git_global(true)
        .git_exclude(true)
        .filter_entry(|entry| {
            let name = entry.file_name().to_string_lossy();
            name != ".git" && name != "node_modules" && name != "target" && name != "__pycache__"
        })
        .build();

    for result in walker {
        if results.len() >= max_items {
            break;
        }
        let Ok(entry) = result else { continue };
        let path = entry.path();
        if path.is_file() {
            let relative = path
                .strip_prefix(root_path)
                .unwrap_or(path)
                .to_string_lossy()
                .replace('\\', "/");
            let name = entry.file_name().to_string_lossy().to_string();
            results.push(WorkspaceFileItem {
                name,
                path: path.to_string_lossy().to_string(),
                relative_path: relative,
            });
        }
    }

    Ok(results)
}
