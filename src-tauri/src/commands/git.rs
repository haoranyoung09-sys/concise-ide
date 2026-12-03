use std::fs;
use std::path::Path;
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

use serde::Serialize;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct GitFileChange {
    pub path: String,
    pub status: String,
    pub staged: bool,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct GitCommitInfo {
    pub hash: String,
    pub message: String,
    pub author: String,
    pub relative_time: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitStatusInfo {
    pub is_repo: bool,
    pub git_available: bool,
    pub branch: String,
    pub ahead: u32,
    pub behind: u32,
    pub staged: Vec<GitFileChange>,
    pub unstaged: Vec<GitFileChange>,
    pub untracked: Vec<GitFileChange>,
}

fn git_command(repo_path: &str) -> Command {
    let mut cmd = Command::new("git");
    cmd.current_dir(repo_path)
        .env("GIT_TERMINAL_PROMPT", "0")
        .arg("-c")
        .arg("core.quotepath=false");
    #[cfg(target_os = "windows")]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd
}

fn run_git(repo_path: &str, args: &[&str]) -> Result<String, String> {
    let output = git_command(repo_path)
        .args(args)
        .output()
        .map_err(|e| format!("无法执行 git 命令: {e}"))?;

    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
        let detail = if !stderr.is_empty() { stderr } else { stdout };
        Err(if detail.is_empty() {
            format!("git {} 执行失败", args.first().copied().unwrap_or(""))
        } else {
            detail
        })
    }
}

fn parse_branch_header(line: &str) -> (String, u32, u32) {
    let rest = line.strip_prefix("## ").unwrap_or(line).trim();

    if let Some(after) = rest.strip_prefix("No commits yet on ") {
        return (after.trim().to_string(), 0, 0);
    }
    if let Some(after) = rest.strip_prefix("Initial commit on ") {
        return (after.trim().to_string(), 0, 0);
    }
    if rest.starts_with("HEAD (no branch)") {
        return ("HEAD".to_string(), 0, 0);
    }

    let mut ahead = 0u32;
    let mut behind = 0u32;

    if let (Some(open), Some(close)) = (rest.rfind('['), rest.rfind(']')) {
        if close > open {
            let bracket = &rest[open + 1..close];
            for part in bracket.split(',') {
                let p = part.trim();
                if let Some(n) = p.strip_prefix("ahead ") {
                    ahead = n.trim().parse().unwrap_or(0);
                } else if let Some(n) = p.strip_prefix("behind ") {
                    behind = n.trim().parse().unwrap_or(0);
                }
            }
        }
    }

    let before_bracket = rest.split(" [").next().unwrap_or(rest);
    let branch = before_bracket
        .split("...")
        .next()
        .unwrap_or(before_bracket)
        .trim()
        .to_string();

    (
        if branch.is_empty() {
            "HEAD".to_string()
        } else {
            branch
        },
        ahead,
        behind,
    )
}

fn parse_porcelain_status(output: &str) -> (String, u32, u32, Vec<GitFileChange>, Vec<GitFileChange>, Vec<GitFileChange>) {
    let mut branch = "HEAD".to_string();
    let mut ahead = 0u32;
    let mut behind = 0u32;
    let mut staged = Vec::new();
    let mut unstaged = Vec::new();
    let mut untracked = Vec::new();

    for line in output.lines() {
        if line.starts_with("## ") {
            let parsed = parse_branch_header(line);
            branch = parsed.0;
            ahead = parsed.1;
            behind = parsed.2;
            continue;
        }
        if line.len() < 4 {
            continue;
        }
        let bytes = line.as_bytes();
        let x = bytes[0] as char;
        let y = bytes[1] as char;
        let raw_path = line[3..].trim();
        let path = if let Some((_, new_name)) = raw_path.split_once(" -> ") {
            new_name.trim_matches('"').to_string()
        } else {
            raw_path.trim_matches('"').to_string()
        };

        if x == '?' && y == '?' {
            untracked.push(GitFileChange {
                path,
                status: "U".to_string(),
                staged: false,
            });
            continue;
        }

        if x != ' ' && x != '?' {
            staged.push(GitFileChange {
                path: path.clone(),
                status: x.to_string(),
                staged: true,
            });
        }

        if y != ' ' && y != '?' {
            unstaged.push(GitFileChange {
                path,
                status: y.to_string(),
                staged: false,
            });
        }
    }

    (branch, ahead, behind, staged, unstaged, untracked)
}

fn has_head_commit(repo_path: &str) -> bool {
    run_git(repo_path, &["rev-parse", "--verify", "HEAD"]).is_ok()
}

async fn run_blocking<T, F>(f: F) -> Result<T, String>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, String> + Send + 'static,
{
    tokio::task::spawn_blocking(f)
        .await
        .map_err(|e| format!("Git 后台任务异常: {e}"))?
}

#[tauri::command]
pub async fn git_status(repo_path: String) -> Result<GitStatusInfo, String> {
    run_blocking(move || {
        if !Path::new(&repo_path).exists() {
            return Err("工作区目录不存在".to_string());
        }

        let check = git_command(&repo_path)
            .args(["rev-parse", "--is-inside-work-tree"])
            .output();

        let output = match check {
            Ok(out) => out,
            Err(_) => {
                return Ok(GitStatusInfo {
                    is_repo: false,
                    git_available: false,
                    branch: String::new(),
                    ahead: 0,
                    behind: 0,
                    staged: Vec::new(),
                    unstaged: Vec::new(),
                    untracked: Vec::new(),
                });
            }
        };

        if !output.status.success() {
            return Ok(GitStatusInfo {
                is_repo: false,
                git_available: true,
                branch: String::new(),
                ahead: 0,
                behind: 0,
                staged: Vec::new(),
                unstaged: Vec::new(),
                untracked: Vec::new(),
            });
        }

        let raw = run_git(&repo_path, &["status", "--porcelain=v1", "-b", "-uall"])?;
        let (branch, ahead, behind, staged, unstaged, untracked) = parse_porcelain_status(&raw);

        Ok(GitStatusInfo {
            is_repo: true,
            git_available: true,
            branch,
            ahead,
            behind,
            staged,
            unstaged,
            untracked,
        })
    })
    .await
}

#[tauri::command]
pub async fn git_init(repo_path: String) -> Result<(), String> {
    run_blocking(move || {
        run_git(&repo_path, &["init"])?;
        Ok(())
    })
    .await
}

#[tauri::command]
pub async fn git_stage(repo_path: String, paths: Vec<String>) -> Result<(), String> {
    run_blocking(move || {
        if paths.is_empty() {
            run_git(&repo_path, &["add", "-A"])?;
        } else {
            let mut args: Vec<&str> = vec!["add", "--"];
            for p in &paths {
                args.push(p.as_str());
            }
            run_git(&repo_path, &args)?;
        }
        Ok(())
    })
    .await
}

#[tauri::command]
pub async fn git_unstage(repo_path: String, paths: Vec<String>) -> Result<(), String> {
    run_blocking(move || {
        if has_head_commit(&repo_path) {
            if paths.is_empty() {
                run_git(&repo_path, &["reset", "HEAD"])?;
            } else {
                let mut args: Vec<&str> = vec!["reset", "HEAD", "--"];
                for p in &paths {
                    args.push(p.as_str());
                }
                run_git(&repo_path, &args)?;
            }
        } else if paths.is_empty() {
            run_git(&repo_path, &["rm", "--cached", "-r", "--quiet", "."])?;
        } else {
            let mut args: Vec<&str> = vec!["rm", "--cached", "--"];
            for p in &paths {
                args.push(p.as_str());
            }
            run_git(&repo_path, &args)?;
        }
        Ok(())
    })
    .await
}

#[tauri::command]
pub async fn git_discard(
    repo_path: String,
    path: String,
    is_untracked: bool,
) -> Result<(), String> {
    run_blocking(move || {
        if is_untracked {
            let root = Path::new(&repo_path)
                .canonicalize()
                .map_err(|e| format!("无法解析工作区路径: {e}"))?;
            let candidate = root.join(&path);
            let canonical = candidate
                .canonicalize()
                .map_err(|e| format!("无法访问文件 {path}: {e}"))?;
            if !canonical.starts_with(&root) {
                return Err("拒绝删除工作区外部路径".to_string());
            }
            if canonical.is_dir() {
                fs::remove_dir_all(&canonical).map_err(|e| format!("删除目录失败: {e}"))?;
            } else {
                fs::remove_file(&canonical).map_err(|e| format!("删除文件失败: {e}"))?;
            }
        } else {
            run_git(&repo_path, &["checkout", "--", &path])?;
        }
        Ok(())
    })
    .await
}

#[tauri::command]
pub async fn git_commit(repo_path: String, message: String) -> Result<String, String> {
    run_blocking(move || {
        let trimmed = message.trim();
        if trimmed.is_empty() {
            return Err("提交信息不能为空".to_string());
        }
        run_git(&repo_path, &["commit", "-m", trimmed])
    })
    .await
}

#[tauri::command]
pub async fn git_log(repo_path: String, limit: Option<usize>) -> Result<Vec<GitCommitInfo>, String> {
    run_blocking(move || {
        if !has_head_commit(&repo_path) {
            return Ok(Vec::new());
        }
        let count = limit.unwrap_or(15).clamp(1, 100).to_string();
        let raw = run_git(
            &repo_path,
            &[
                "log",
                "-n",
                &count,
                "--pretty=format:%h%x1f%s%x1f%an%x1f%ar",
            ],
        )?;

        let mut commits = Vec::new();
        for line in raw.lines() {
            let parts: Vec<&str> = line.split('\x1f').collect();
            if parts.len() >= 4 {
                commits.push(GitCommitInfo {
                    hash: parts[0].to_string(),
                    message: parts[1].to_string(),
                    author: parts[2].to_string(),
                    relative_time: parts[3].to_string(),
                });
            }
        }
        Ok(commits)
    })
    .await
}

#[tauri::command]
pub async fn git_pull(repo_path: String) -> Result<String, String> {
    run_blocking(move || run_git(&repo_path, &["pull"])).await
}

#[tauri::command]
pub async fn git_push(repo_path: String) -> Result<String, String> {
    run_blocking(move || run_git(&repo_path, &["push"])).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_branch_header_variants() {
        assert_eq!(
            parse_branch_header("## main...origin/main [ahead 2, behind 1]"),
            ("main".to_string(), 2, 1)
        );
        assert_eq!(
            parse_branch_header("## No commits yet on master"),
            ("master".to_string(), 0, 0)
        );
        assert_eq!(
            parse_branch_header("## feature/ui...origin/feature/ui [ahead 3]"),
            ("feature/ui".to_string(), 3, 0)
        );
        assert_eq!(
            parse_branch_header("## HEAD (no branch)"),
            ("HEAD".to_string(), 0, 0)
        );
    }

    #[test]
    fn test_parse_porcelain_status_mixed_changes() {
        let sample = "\
## main...origin/main [ahead 1]
M  src/App.tsx
MM src/main.tsx
A  new_file.py
 D deleted.rs
?? untracked.cpp
R  old.txt -> renamed.txt
";
        let (branch, ahead, behind, staged, unstaged, untracked) = parse_porcelain_status(sample);
        assert_eq!(branch, "main");
        assert_eq!(ahead, 1);
        assert_eq!(behind, 0);
        assert_eq!(staged.len(), 4);
        assert_eq!(unstaged.len(), 2);
        assert_eq!(untracked.len(), 1);
        assert_eq!(staged[3].path, "renamed.txt");
        assert_eq!(untracked[0].path, "untracked.cpp");
    }

    #[tokio::test]
    async fn test_git_lifecycle_in_temp_repo() {
        let temp = std::env::temp_dir().join(format!("ide_git_test_{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&temp).expect("create temp dir");
        let repo = temp.to_string_lossy().to_string();

        // Not a repo initially
        let initial = git_status(repo.clone()).await.expect("status before init");
        assert!(initial.git_available);
        assert!(!initial.is_repo);

        // Init repo
        git_init(repo.clone()).await.expect("git init");
        run_git(&repo, &["config", "user.email", "test@example.com"]).expect("set email");
        run_git(&repo, &["config", "user.name", "Test User"]).expect("set name");

        // Create file (including Chinese filename)
        fs::write(temp.join("hello.py"), "print('hi')\n").expect("write hello.py");
        fs::write(temp.join("测试.rs"), "fn main() {}\n").expect("write 测试.rs");

        let st = git_status(repo.clone()).await.expect("status untracked");
        assert!(st.is_repo);
        assert_eq!(st.untracked.len(), 2);
        assert!(st.untracked.iter().any(|f| f.path == "测试.rs"));

        // Stage & unstage before first commit (unborn HEAD)
        git_stage(repo.clone(), vec!["hello.py".to_string()])
            .await
            .expect("stage");
        let st_staged = git_status(repo.clone()).await.expect("status staged");
        assert_eq!(st_staged.staged.len(), 1);

        git_unstage(repo.clone(), vec!["hello.py".to_string()])
            .await
            .expect("unstage unborn");
        let st_unstaged = git_status(repo.clone()).await.expect("status unstaged");
        assert_eq!(st_unstaged.staged.len(), 0);

        // Stage all and commit
        git_stage(repo.clone(), vec![]).await.expect("stage all");
        git_commit(repo.clone(), "Initial commit".to_string())
            .await
            .expect("commit");

        let log = git_log(repo.clone(), Some(5)).await.expect("log");
        assert_eq!(log.len(), 1);
        assert_eq!(log[0].message, "Initial commit");

        // Modify and discard
        fs::write(temp.join("hello.py"), "print('changed')\n").expect("modify");
        let st_mod = git_status(repo.clone()).await.expect("status modified");
        assert_eq!(st_mod.unstaged.len(), 1);

        git_discard(repo.clone(), "hello.py".to_string(), false)
            .await
            .expect("discard");
        let content = fs::read_to_string(temp.join("hello.py")).expect("read after discard");
        assert_eq!(content.replace("\r\n", "\n"), "print('hi')\n");

        // Discard untracked file
        fs::write(temp.join("scratch.txt"), "temp").expect("write scratch");
        git_discard(repo.clone(), "scratch.txt".to_string(), true)
            .await
            .expect("discard untracked");
        assert!(!temp.join("scratch.txt").exists());

        // Reject path traversal on discard untracked
        assert!(git_discard(repo.clone(), "..".to_string(), true)
            .await
            .is_err());

        // Reject empty commit message
        assert!(git_commit(repo.clone(), "   ".to_string()).await.is_err());

        let _ = fs::remove_dir_all(&temp);
    }
}
