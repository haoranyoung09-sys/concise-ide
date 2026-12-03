use std::collections::HashMap;
use std::io::Write;
use std::sync::Mutex;
use std::time::Duration;

use portable_pty::{Child, MasterPty};
use tokio::sync::oneshot;

pub struct PtySession {
    pub master: Box<dyn MasterPty + Send>,
    pub writer: Box<dyn Write + Send>,
    pub child: Box<dyn Child + Send + Sync>,
}

pub struct AppState {
    pub pty_sessions: Mutex<HashMap<String, PtySession>>,
    pub http_client: reqwest::Client,
    pub fim_cancel: Mutex<Option<(u64, oneshot::Sender<()>)>>,
}

impl AppState {
    pub fn new() -> Self {
        let http_client = reqwest::Client::builder()
            .connect_timeout(Duration::from_secs(3))
            .no_proxy()
            .build()
            .expect("failed to build HTTP client");

        Self {
            pty_sessions: Mutex::new(HashMap::new()),
            http_client,
            fim_cancel: Mutex::new(None),
        }
    }
}

impl Default for AppState {
    fn default() -> Self {
        Self::new()
    }
}
