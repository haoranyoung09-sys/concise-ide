use std::fs;
use std::path::PathBuf;

use serde::{Deserialize, Serialize};

fn default_theme() -> String {
    "dark".to_string()
}

fn default_true() -> bool {
    true
}

fn default_line_height() -> u32 {
    22
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub ollama_base_url: String,
    pub fim_model: String,
    pub agent_model: String,
    pub fim_enabled: bool,
    pub fim_debounce_ms: u32,
    pub editor_font_size: u32,
    pub editor_tab_size: u32,
    #[serde(default = "default_theme")]
    pub theme: String,
    #[serde(default = "default_true")]
    pub editor_minimap: bool,
    #[serde(default)]
    pub editor_word_wrap: bool,
    #[serde(default = "default_line_height")]
    pub editor_line_height: u32,
    pub last_workspace: Option<String>,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            ollama_base_url: "http://127.0.0.1:11434".to_string(),
            fim_model: String::new(),
            agent_model: String::new(),
            fim_enabled: true,
            fim_debounce_ms: 280,
            editor_font_size: 14,
            editor_tab_size: 4,
            theme: default_theme(),
            editor_minimap: true,
            editor_word_wrap: false,
            editor_line_height: default_line_height(),
            last_workspace: None,
        }
    }
}

fn settings_file_path() -> Result<PathBuf, String> {
    if let Ok(custom) = std::env::var("CONCISE_IDE_SETTINGS_PATH") {
        let trimmed = custom.trim();
        if !trimmed.is_empty() {
            return Ok(PathBuf::from(trimmed));
        }
    }
    let base = dirs::config_dir().ok_or_else(|| "无法定位系统配置目录".to_string())?;
    Ok(base.join("IDE").join("settings.json"))
}

#[tauri::command]
pub fn load_settings() -> Result<AppSettings, String> {
    let path = settings_file_path()?;
    if !path.exists() {
        return Ok(AppSettings::default());
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("读取配置失败: {}", e))?;
    serde_json::from_str(&content).or_else(|_| Ok(AppSettings::default()))
}

#[tauri::command]
pub fn save_settings(settings: AppSettings) -> Result<(), String> {
    let path = settings_file_path()?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建配置目录失败: {}", e))?;
    }
    let json = serde_json::to_string_pretty(&settings)
        .map_err(|e| format!("序列化配置失败: {}", e))?;
    fs::write(&path, json).map_err(|e| format!("保存配置失败: {}", e))
}
