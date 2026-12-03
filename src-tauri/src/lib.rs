pub mod commands;
pub mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::new())
        .invoke_handler(tauri::generate_handler![
            commands::fs::read_dir_entries,
            commands::fs::read_text_file,
            commands::fs::write_text_file,
            commands::fs::create_file,
            commands::fs::create_dir,
            commands::fs::rename_path,
            commands::fs::delete_path,
            commands::fs::list_workspace_files,
            commands::pty::pty_spawn,
            commands::pty::pty_write,
            commands::pty::pty_resize,
            commands::pty::pty_kill,
            commands::settings::load_settings,
            commands::settings::save_settings,
            commands::ollama::ollama_check_health,
            commands::ollama::ollama_list_models,
            commands::ollama::ollama_fim_complete,
            commands::ollama::ollama_fim_cancel,
            commands::git::git_status,
            commands::git::git_init,
            commands::git::git_stage,
            commands::git::git_unstage,
            commands::git::git_discard,
            commands::git::git_commit,
            commands::git::git_log,
            commands::git::git_pull,
            commands::git::git_push,
        ])
        .run(tauri::generate_context!())
        .expect("error while running IDE application");
}
