use std::time::Duration;

use serde::{Deserialize, Serialize};
use tauri::State;
use tokio::sync::oneshot;

use crate::state::AppState;

#[derive(Debug, Deserialize)]
struct OllamaTagsResponse {
    models: Vec<OllamaRawModel>,
}

#[derive(Debug, Deserialize)]
struct OllamaRawModel {
    name: String,
    #[serde(default)]
    size: u64,
    #[serde(default)]
    details: Option<OllamaModelDetails>,
}

#[derive(Debug, Deserialize)]
struct OllamaModelDetails {
    family: Option<String>,
    parameter_size: Option<String>,
    quantization_level: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OllamaModelInfo {
    pub name: String,
    pub size_gb: f64,
    pub family: Option<String>,
    pub parameter_size: Option<String>,
    pub quantization: Option<String>,
}

#[derive(Debug, Deserialize)]
struct OllamaVersionResponse {
    version: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OllamaHealth {
    pub connected: bool,
    pub version: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize)]
struct OllamaGenerateOptions {
    temperature: f32,
    top_p: f32,
    repeat_penalty: f32,
    num_predict: i32,
    stop: Vec<String>,
}

#[derive(Debug, Serialize)]
struct OllamaGenerateRequest {
    model: String,
    prompt: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    suffix: Option<String>,
    stream: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    raw: Option<bool>,
    keep_alive: String,
    options: OllamaGenerateOptions,
}

#[derive(Debug, Deserialize)]
struct OllamaGenerateResponse {
    #[serde(default)]
    response: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OllamaFimResponse {
    pub completion: String,
    pub model_used: String,
    pub cancelled: bool,
}

const FIM_STOP_TOKENS: &[&str] = &[
    "<|file_separator|>",
    "<|fim_prefix|>",
    "<|fim_suffix|>",
    "<|fim_middle|>",
    "<eos>",
    "<start_of_turn>",
    "<end_of_turn>",
    "<|endoftext|>",
    "<|EOT|>",
    "<｜fim▁begin｜>",
    "<｜fim▁hole｜>",
    "<｜fim▁end｜>",
    "# %%",
    "```",
    "\n\n",
    "\n\n\n",
];

fn normalize_url(base_url: &str) -> String {
    base_url.trim().trim_end_matches('/').to_string()
}

fn is_mid_line_cursor(prefix: &str) -> bool {
    let current_line = prefix.rsplit('\n').next().unwrap_or(prefix);
    !current_line.trim().is_empty()
}

fn fim_stop_list(mid_line: bool) -> Vec<String> {
    let mut stops: Vec<String> = FIM_STOP_TOKENS.iter().map(|s| (*s).to_string()).collect();
    if mid_line {
        stops.push("\n".to_string());
    }
    stops
}

/// Ollama's `codegemma` GGUF/tokenizer splits `<|fim_prefix|>`/`<|fim_suffix|>`/`<|fim_middle|>`
/// into multiple literal text tokens instead of single control tokens, which causes
/// prompt-echoing and garbled completions whenever `.Suffix` triggers the FIM template.
/// Using clean prefix-continuation mode (`suffix: None`) with a filename comment header
/// produces accurate, low-latency completions on `codegemma`.
fn should_use_prefix_only_mode(model: &str) -> bool {
    model.to_lowercase().contains("codegemma")
}

fn format_file_header(file_name: Option<&str>, language: Option<&str>) -> Option<String> {
    let name = file_name?.trim();
    if name.is_empty() {
        return None;
    }
    let lang = language.unwrap_or("").to_lowercase();
    let ext = name
        .rsplit('.')
        .next()
        .unwrap_or("")
        .to_lowercase();

    let header = match lang.as_str() {
        "python" | "shell" | "yaml" | "toml" | "ruby" | "dockerfile" | "ini" => {
            format!("# {name}\n")
        }
        "c" | "cpp" | "rust" | "javascript" | "typescript" | "go" | "java" | "csharp" | "css"
        | "scss" | "less" | "swift" | "kotlin" => format!("// {name}\n"),
        "sql" | "lua" => format!("-- {name}\n"),
        "html" | "xml" | "markdown" => format!("<!-- {name} -->\n"),
        _ => match ext.as_str() {
            "py" | "sh" | "bash" | "zsh" | "yml" | "yaml" | "toml" | "rb" => format!("# {name}\n"),
            "c" | "cc" | "cpp" | "cxx" | "h" | "hpp" | "rs" | "js" | "jsx" | "ts" | "tsx"
            | "go" | "java" | "cs" => format!("// {name}\n"),
            "sql" | "lua" => format!("-- {name}\n"),
            "html" | "htm" | "xml" | "md" => format!("<!-- {name} -->\n"),
            _ => return None,
        },
    };
    Some(header)
}

fn prepare_prompt_with_header(
    prefix: &str,
    file_name: Option<&str>,
    language: Option<&str>,
) -> String {
    if let Some(header) = format_file_header(file_name, language) {
        let first_line = prefix.lines().next().unwrap_or("").trim();
        let header_trimmed = header.trim();
        if first_line != header_trimmed && !prefix.starts_with(&header) {
            return format!("{header}{prefix}");
        }
    }
    prefix.to_string()
}

fn build_raw_fim_prompt(model: &str, prefix: &str, suffix: &str) -> String {
    let lower = model.to_lowercase();
    if lower.contains("codegemma")
        || (lower.contains("qwen") && lower.contains("coder"))
        || lower.contains("starcoder")
    {
        format!("<|fim_prefix|>{prefix}<|fim_suffix|>{suffix}<|fim_middle|>")
    } else if lower.contains("codellama") {
        format!("<PRE> {prefix} <SUF>{suffix} <MID>")
    } else if lower.contains("deepseek") && lower.contains("coder") {
        format!("<｜fim▁begin｜>{prefix}<｜fim▁hole｜>{suffix}<｜fim▁end｜>")
    } else {
        prefix.to_string()
    }
}

fn clean_fim_completion(raw: &str, prefix: &str, suffix: &str) -> String {
    let mut text = raw.replace("\r\n", "\n");

    // If a non-FIM chat model wrapped code in markdown fences, unwrap it before stripping tokens.
    let trimmed = text.trim();
    if trimmed.starts_with("```") && trimmed.ends_with("```") && trimmed.len() >= 6 {
        let inner = &trimmed[3..trimmed.len() - 3];
        if let Some(nl_idx) = inner.find('\n') {
            text = inner[nl_idx + 1..].trim_end_matches('\n').to_string();
        } else {
            text = inner.to_string();
        }
    }

    for token in FIM_STOP_TOKENS {
        if !token.trim().is_empty() {
            text = text.replace(token, "");
        }
    }
    for extra in ["<PRE>", "<SUF>", "<MID>", "<EOT>"] {
        text = text.replace(extra, "");
    }

    // Prevent echoing the current line prefix or duplicating leading indentation.
    let current_line = prefix.rsplit('\n').next().unwrap_or(prefix);
    if !current_line.is_empty() {
        if current_line.trim().is_empty() {
            if let Some(rest) = text.strip_prefix(current_line) {
                text = rest.to_string();
            }
        } else {
            let trimmed_line = current_line.trim_start();
            if current_line.len() >= 3 && text.starts_with(current_line) {
                text = text[current_line.len()..].to_string();
            } else if trimmed_line.len() >= 3 && text.starts_with(trimmed_line) {
                text = text[trimmed_line.len()..].to_string();
            }
        }
    }

    // Remove overlap between end of completion and start of suffix's first line.
    let suffix_first_line = suffix.split('\n').next().unwrap_or("");
    if !suffix_first_line.is_empty() && !text.is_empty() {
        let max_overlap = text.len().min(suffix_first_line.len());
        let mut overlap = 0;
        for len in (1..=max_overlap).rev() {
            if text.is_char_boundary(text.len() - len)
                && suffix_first_line.is_char_boundary(len)
                && text.ends_with(&suffix_first_line[..len])
            {
                overlap = len;
                break;
            }
        }
        if overlap > 0 {
            text.truncate(text.len() - overlap);
        }
    }

    // Drop trailing lines that already appear at the start of suffix (e.g. closing braces).
    let suffix_trimmed_start = suffix.trim_start_matches('\n');
    if !suffix_trimmed_start.is_empty() && text.contains('\n') {
        let first_suffix_code_line = suffix_trimmed_start.lines().next().unwrap_or("").trim();
        if !first_suffix_code_line.is_empty() {
            while let Some(last_nl) = text.rfind('\n') {
                if text[last_nl + 1..].trim() == first_suffix_code_line {
                    text.truncate(last_nl);
                } else {
                    break;
                }
            }
        }
    }

    text.trim_end_matches('\n').to_string()
}

fn resolve_model_fallback_match(requested: &str, available: &[String]) -> Option<String> {
    let req = requested.trim();
    if req.is_empty() {
        return None;
    }
    if let Some(exact) = available.iter().find(|m| m.eq_ignore_ascii_case(req)) {
        return Some(exact.clone());
    }
    let req_base = req.split(':').next().unwrap_or(req).to_lowercase();
    let prefix = format!("{req_base}:");
    available
        .iter()
        .find(|m| m.to_lowercase().starts_with(&prefix))
        .cloned()
}

async fn send_generate(
    client: &reqwest::Client,
    url: &str,
    payload: &OllamaGenerateRequest,
) -> Result<reqwest::Response, String> {
    client
        .post(url)
        .timeout(Duration::from_secs(25))
        .json(payload)
        .send()
        .await
        .map_err(|e| format!("无法连接 Ollama ({url}): {e}"))
}

#[tauri::command]
pub async fn ollama_check_health(
    state: State<'_, AppState>,
    base_url: String,
) -> Result<OllamaHealth, String> {
    let url = format!("{}/api/version", normalize_url(&base_url));
    match state
        .http_client
        .get(&url)
        .timeout(Duration::from_secs(3))
        .send()
        .await
    {
        Ok(resp) if resp.status().is_success() => {
            let parsed = resp.json::<OllamaVersionResponse>().await.ok();
            Ok(OllamaHealth {
                connected: true,
                version: parsed.and_then(|v| v.version),
                error: None,
            })
        }
        Ok(resp) => Ok(OllamaHealth {
            connected: false,
            version: None,
            error: Some(format!("HTTP {}", resp.status())),
        }),
        Err(err) => Ok(OllamaHealth {
            connected: false,
            version: None,
            error: Some(err.to_string()),
        }),
    }
}

#[tauri::command]
pub async fn ollama_list_models(
    state: State<'_, AppState>,
    base_url: String,
) -> Result<Vec<OllamaModelInfo>, String> {
    let url = format!("{}/api/tags", normalize_url(&base_url));
    let resp = state
        .http_client
        .get(&url)
        .timeout(Duration::from_secs(10))
        .send()
        .await
        .map_err(|e| format!("无法连接 Ollama ({}): {}", url, e))?;

    if !resp.status().is_success() {
        return Err(format!("Ollama 返回状态码 {}", resp.status()));
    }

    let data = resp
        .json::<OllamaTagsResponse>()
        .await
        .map_err(|e| format!("解析 Ollama 模型列表失败: {}", e))?;

    let mut models: Vec<OllamaModelInfo> = data
        .models
        .into_iter()
        .map(|m| {
            let details = m.details;
            OllamaModelInfo {
                name: m.name,
                size_gb: ((m.size as f64 / (1024.0 * 1024.0 * 1024.0)) * 100.0).round() / 100.0,
                family: details.as_ref().and_then(|d| d.family.clone()),
                parameter_size: details.as_ref().and_then(|d| d.parameter_size.clone()),
                quantization: details.as_ref().and_then(|d| d.quantization_level.clone()),
            }
        })
        .collect();

    models.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(models)
}

#[tauri::command]
pub fn ollama_fim_cancel(state: State<'_, AppState>, request_id: u64) -> Result<(), String> {
    let mut guard = state
        .fim_cancel
        .lock()
        .map_err(|_| "FIM 状态锁不可用".to_string())?;
    if let Some((active_id, _)) = guard.as_ref() {
        if *active_id == request_id {
            if let Some((_, tx)) = guard.take() {
                let _ = tx.send(());
            }
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn ollama_fim_complete(
    state: State<'_, AppState>,
    base_url: String,
    model: String,
    prefix: String,
    suffix: String,
    request_id: u64,
    file_name: Option<String>,
    language: Option<String>,
) -> Result<OllamaFimResponse, String> {
    let model_trimmed = model.trim().to_string();
    if model_trimmed.is_empty() {
        return Err("未配置 FIM 模型".to_string());
    }

    let (cancel_tx, cancel_rx) = oneshot::channel::<()>();
    {
        let mut guard = state
            .fim_cancel
            .lock()
            .map_err(|_| "FIM 状态锁不可用".to_string())?;
        if let Some((_, prev_tx)) = guard.take() {
            let _ = prev_tx.send(());
        }
        *guard = Some((request_id, cancel_tx));
    }

    let base = normalize_url(&base_url);
    let url = format!("{base}/api/generate");
    let client = state.http_client.clone();
    let initial_model = model_trimmed.clone();

    let work = async move {
        let mut active_model = initial_model;
        let mid_line = is_mid_line_cursor(&prefix);
        let stops = fim_stop_list(mid_line);
        let num_predict = if mid_line { 64 } else { 96 };
        let prompt_with_header =
            prepare_prompt_with_header(&prefix, file_name.as_deref(), language.as_deref());

        let make_std_payload = |mdl: &str| {
            let prefix_only = should_use_prefix_only_mode(mdl);
            let effective_suffix = if prefix_only {
                None
            } else if suffix.is_empty() {
                Some("\n".to_string())
            } else {
                Some(suffix.clone())
            };

            OllamaGenerateRequest {
                model: mdl.to_string(),
                prompt: prompt_with_header.clone(),
                suffix: effective_suffix,
                stream: false,
                // Bypass chat/instruct templates (e.g. codegemma:7b's <start_of_turn>user)
                // when running in raw prefix-continuation mode so the model outputs code, not prose.
                raw: if prefix_only { Some(true) } else { None },
                keep_alive: "10m".to_string(),
                options: OllamaGenerateOptions {
                    temperature: 0.05,
                    top_p: 0.9,
                    repeat_penalty: 1.0,
                    num_predict,
                    stop: stops.clone(),
                },
            }
        };

        let mut resp = send_generate(&client, &url, &make_std_payload(&active_model)).await?;

        // If configured model name (e.g. "codegemma") isn't exact, try matching installed tag (e.g. "codegemma:2b").
        if resp.status().as_u16() == 404 {
            let tags_url = format!("{base}/api/tags");
            if let Ok(tags_resp) = client
                .get(&tags_url)
                .timeout(Duration::from_secs(5))
                .send()
                .await
            {
                if let Ok(parsed) = tags_resp.json::<OllamaTagsResponse>().await {
                    let names: Vec<String> = parsed.models.into_iter().map(|m| m.name).collect();
                    if let Some(matched) = resolve_model_fallback_match(&active_model, &names) {
                        if matched != active_model {
                            active_model = matched;
                            resp =
                                send_generate(&client, &url, &make_std_payload(&active_model))
                                    .await?;
                        }
                    }
                }
            }
        }

        // If a non-codegemma model template doesn't support Ollama's `suffix` field (HTTP 400),
        // retry with explicit raw FIM tokens.
        if resp.status().as_u16() == 400 && !should_use_prefix_only_mode(&active_model) {
            let body = resp.text().await.unwrap_or_default();
            let lower = body.to_lowercase();
            if lower.contains("suffix") || lower.contains("insert") {
                let raw_payload = OllamaGenerateRequest {
                    model: active_model.clone(),
                    prompt: build_raw_fim_prompt(&active_model, &prompt_with_header, &suffix),
                    suffix: None,
                    stream: false,
                    raw: Some(true),
                    keep_alive: "10m".to_string(),
                    options: OllamaGenerateOptions {
                        temperature: 0.05,
                        top_p: 0.9,
                        repeat_penalty: 1.0,
                        num_predict,
                        stop: stops.clone(),
                    },
                };
                resp = send_generate(&client, &url, &raw_payload).await?;
            } else {
                return Err(format!("Ollama 请求失败 (400): {body}"));
            }
        }

        if !resp.status().is_success() {
            let status = resp.status();
            let err_body = resp.text().await.unwrap_or_default();
            if status.as_u16() == 404 {
                return Err(format!("未找到模型 \"{active_model}\"，请在设置中选择已安装的本地模型"));
            }
            return Err(format!("Ollama 补全失败 ({status}): {err_body}"));
        }

        let parsed = resp
            .json::<OllamaGenerateResponse>()
            .await
            .map_err(|e| format!("解析 Ollama 补全响应失败: {e}"))?;

        let cleaned = clean_fim_completion(&parsed.response, &prefix, &suffix);
        Ok(OllamaFimResponse {
            completion: cleaned,
            model_used: active_model,
            cancelled: false,
        })
    };

    let result = tokio::select! {
        _ = cancel_rx => Ok(OllamaFimResponse {
            completion: String::new(),
            model_used: model_trimmed,
            cancelled: true,
        }),
        res = work => res,
    };

    if let Ok(mut guard) = state.fim_cancel.lock() {
        if let Some((active_id, _)) = guard.as_ref() {
            if *active_id == request_id {
                guard.take();
            }
        }
    }

    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_normalize_url() {
        assert_eq!(
            normalize_url(" http://127.0.0.1:11434/// "),
            "http://127.0.0.1:11434"
        );
    }

    #[test]
    fn test_should_use_prefix_only_mode() {
        assert!(should_use_prefix_only_mode("codegemma:2b"));
        assert!(should_use_prefix_only_mode("codegemma:7b"));
        assert!(should_use_prefix_only_mode("CodeGemma"));
        assert!(!should_use_prefix_only_mode("qwen2.5-coder:1.5b"));
        assert!(!should_use_prefix_only_mode("starcoder2:3b"));
    }

    #[test]
    fn test_prepare_prompt_with_header() {
        assert_eq!(
            prepare_prompt_with_header("print(\"Hello", Some("test1.py"), Some("python")),
            "# test1.py\nprint(\"Hello"
        );
        // Should not duplicate header if already present
        assert_eq!(
            prepare_prompt_with_header("# test1.py\nprint(\"Hello", Some("test1.py"), Some("python")),
            "# test1.py\nprint(\"Hello"
        );
        assert_eq!(
            prepare_prompt_with_header("fn main() {", Some("main.rs"), Some("rust")),
            "// main.rs\nfn main() {"
        );
    }

    #[test]
    fn test_is_mid_line_cursor() {
        assert!(is_mid_line_cursor("print(\"Hello"));
        assert!(!is_mid_line_cursor("def add(a, b):\n    "));
        assert!(!is_mid_line_cursor(""));
    }

    #[test]
    fn test_clean_fim_strips_tokens_echo_and_overlap() {
        let raw = "print(\"hi\")<|file_separator|>";
        assert_eq!(clean_fim_completion(raw, "", ""), "print(\"hi\")");

        // Strip echoed current-line prefix
        assert_eq!(
            clean_fim_completion("print(\"Hello, World!\")", "print(\"Hell", "\")"),
            "o, World!"
        );

        // Strip doubled indentation
        assert_eq!(
            clean_fim_completion("    return a + b", "def add(a, b):\n    ", ""),
            "return a + b"
        );

        let raw_overlap = "hello\")";
        assert_eq!(
            clean_fim_completion(raw_overlap, "print(\"", "\")\nnext"),
            "hello"
        );
    }

    #[test]
    fn test_clean_fim_unwraps_markdown_fence() {
        let raw = "```python\ndef add(a, b):\n    return a + b\n```";
        assert_eq!(
            clean_fim_completion(raw, "", ""),
            "def add(a, b):\n    return a + b"
        );
    }

    #[test]
    fn test_clean_fim_handles_utf8_suffix_overlap_safely() {
        let raw = "你好世界\")";
        assert_eq!(clean_fim_completion(raw, "print(\"", "\")"), "你好世界");
    }

    #[test]
    fn test_build_raw_fim_prompt_qwen() {
        let prompt = build_raw_fim_prompt("qwen2.5-coder:1.5b", "def f():\n    ", "\nprint(f())");
        assert_eq!(
            prompt,
            "<|fim_prefix|>def f():\n    <|fim_suffix|>\nprint(f())<|fim_middle|>"
        );
    }

    #[test]
    fn test_resolve_model_fallback_match() {
        let models = vec![
            "codegemma:2b".to_string(),
            "demo-chat:8b".to_string(),
        ];
        assert_eq!(
            resolve_model_fallback_match("codegemma", &models),
            Some("codegemma:2b".to_string())
        );
        assert_eq!(
            resolve_model_fallback_match("codegemma:2b", &models),
            Some("codegemma:2b".to_string())
        );
        assert_eq!(resolve_model_fallback_match("llama3", &models), None);
    }

    #[tokio::test]
    async fn test_fim_http_end_to_end_with_mock_ollama() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        use tokio::net::TcpListener;

        let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
        let addr = listener.local_addr().expect("addr");

        let server = tokio::spawn(async move {
            for _ in 0..4 {
                let Ok((mut socket, _)) = listener.accept().await else {
                    break;
                };
                let mut req_bytes = Vec::new();
                let mut tmp = [0u8; 4096];
                let mut expected_total: Option<usize> = None;
                loop {
                    let n = socket.read(&mut tmp).await.unwrap_or(0);
                    if n == 0 {
                        break;
                    }
                    req_bytes.extend_from_slice(&tmp[..n]);
                    if expected_total.is_none() {
                        if let Some(pos) = req_bytes.windows(4).position(|w| w == b"\r\n\r\n") {
                            let headers = String::from_utf8_lossy(&req_bytes[..pos]);
                            let content_len = headers
                                .lines()
                                .find_map(|l| {
                                    let (k, v) = l.split_once(':')?;
                                    if k.eq_ignore_ascii_case("content-length") {
                                        v.trim().parse::<usize>().ok()
                                    } else {
                                        None
                                    }
                                })
                                .unwrap_or(0);
                            expected_total = Some(pos + 4 + content_len);
                        }
                    }
                    if let Some(total) = expected_total {
                        if req_bytes.len() >= total {
                            break;
                        }
                    }
                }
                let req = String::from_utf8_lossy(&req_bytes).to_string();

                let (status, body) = if req.starts_with("GET /api/tags") {
                    (
                        "200 OK",
                        r#"{"models":[{"name":"codegemma:2b","size":1600000000}]}"#.to_string(),
                    )
                } else if req.contains("\"model\":\"codegemma\"") {
                    ("404 Not Found", r#"{"error":"model 'codegemma' not found"}"#.to_string())
                } else if req.contains("\"model\":\"codegemma:2b\"") && !req.contains("\"suffix\"") {
                    (
                        "200 OK",
                        r#"{"response":"return a + b<|file_separator|>"}"#.to_string(),
                    )
                } else if req.contains("\"raw\":true") && req.contains("<|fim_prefix|>") {
                    (
                        "200 OK",
                        r#"{"response":"return x + 1"}"#.to_string(),
                    )
                } else {
                    (
                        "400 Bad Request",
                        r#"{"error":"model does not support insert"}"#.to_string(),
                    )
                };

                let http = format!(
                    "HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                    body.len()
                );
                let _ = socket.write_all(http.as_bytes()).await;
            }
        });

        let client = reqwest::Client::builder()
            .no_proxy()
            .build()
            .expect("client");
        let base = format!("http://{addr}");
        let url = format!("{base}/api/generate");

        // 1. Test 404 fallback ("codegemma" -> "codegemma:2b") + prefix-only mode (no broken suffix)
        let payload = OllamaGenerateRequest {
            model: "codegemma".to_string(),
            prompt: prepare_prompt_with_header("def add(a, b):\n    ", Some("math.py"), Some("python")),
            suffix: None,
            stream: false,
            raw: None,
            keep_alive: "10m".to_string(),
            options: OllamaGenerateOptions {
                temperature: 0.05,
                top_p: 0.9,
                repeat_penalty: 1.0,
                num_predict: 96,
                stop: fim_stop_list(false),
            },
        };
        let resp = send_generate(&client, &url, &payload).await.expect("send 404");
        assert_eq!(resp.status().as_u16(), 404);

        let tags: OllamaTagsResponse = client
            .get(format!("{base}/api/tags"))
            .send()
            .await
            .expect("tags")
            .json()
            .await
            .expect("parse tags");
        let names: Vec<String> = tags.models.into_iter().map(|m| m.name).collect();
        let matched = resolve_model_fallback_match("codegemma", &names).expect("fallback");
        assert_eq!(matched, "codegemma:2b");

        let payload2 = OllamaGenerateRequest {
            model: matched,
            ..payload
        };
        let resp2 = send_generate(&client, &url, &payload2).await.expect("send ok");
        assert!(resp2.status().is_success());
        let parsed: OllamaGenerateResponse = resp2.json().await.expect("json");
        assert_eq!(
            clean_fim_completion(&parsed.response, "def add(a, b):\n    ", ""),
            "return a + b"
        );

        // 2. Test raw FIM request format for non-codegemma model
        let raw_payload = OllamaGenerateRequest {
            model: "qwen2.5-coder:1.5b".to_string(),
            prompt: build_raw_fim_prompt("qwen2.5-coder:1.5b", "def inc(x):\n    ", "\nprint(inc(1))"),
            suffix: None,
            stream: false,
            raw: Some(true),
            keep_alive: "10m".to_string(),
            options: OllamaGenerateOptions {
                temperature: 0.05,
                top_p: 0.9,
                repeat_penalty: 1.0,
                num_predict: 96,
                stop: fim_stop_list(false),
            },
        };
        let resp3 = send_generate(&client, &url, &raw_payload).await.expect("send raw");
        assert!(resp3.status().is_success());
        let parsed3: OllamaGenerateResponse = resp3.json().await.expect("json3");
        assert_eq!(
            clean_fim_completion(&parsed3.response, "def inc(x):\n    ", "\nprint(inc(1))"),
            "return x + 1"
        );

        server.abort();
    }
}
