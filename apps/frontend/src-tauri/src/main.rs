#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{collections::HashMap, fs, sync::Mutex};
use tauri::api::process::{Command, CommandChild, CommandEvent};
use tauri::{Manager, State};

struct BackendProcess(Mutex<Option<CommandChild>>);

fn load_backend_env(handle: &tauri::AppHandle) -> Option<HashMap<String, String>> {
  let mut vars = HashMap::new();

  if let Some(env_path) = handle.path_resolver().resolve_resource("bin/.env") {
    println!("[tauri] resolved backend .env at {:?}", env_path);
    if let Ok(contents) = fs::read_to_string(&env_path) {
      for line in contents.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
          continue;
        }
        if let Some((key, value)) = trimmed.split_once('=') {
          let key = key.trim();
          if key.is_empty() {
            continue;
          }
          let value = value.trim().trim_matches(['\'', '"']);
          vars.insert(key.to_string(), value.to_string());
        }
      }
    }
  }

  if let Some(engine_path) = handle.path_resolver().resolve_resource("bin/query_engine-windows.dll.node") {
    println!("[tauri] resolved prisma engine at {:?}", engine_path);
    if engine_path.exists() {
      vars.insert(
        "PRISMA_QUERY_ENGINE_LIBRARY".to_string(),
        engine_path.to_string_lossy().into_owned(),
      );
      vars.entry("PRISMA_CLIENT_ENGINE_TYPE".to_string())
        .or_insert_with(|| "library".to_string());
    }
  }

  if vars.is_empty() {
    None
  } else {
    Some(vars)
  }
}

fn spawn_backend(handle: tauri::AppHandle, state: State<BackendProcess>) -> tauri::Result<()> {
  let mut command = Command::new_sidecar("property-backend")?;
  if let Some(envs) = load_backend_env(&handle) {
    command = command.envs(envs);
  }
  let (mut rx, child) = command
    .spawn()
    .expect("failed to start bundled backend");

  *state.0.lock().expect("backend lock poisoned") = Some(child);

  tauri::async_runtime::spawn(async move {
    while let Some(event) = rx.recv().await {
      match event {
        CommandEvent::Stdout(line) | CommandEvent::Stderr(line) => {
          println!("[backend] {line}");
        }
        CommandEvent::Error(line) => {
          eprintln!("[backend:error] {line}");
        }
        _ => {}
      }
    }
  });

  Ok(())
}

fn main() {
  tauri::Builder::default()
    .manage(BackendProcess(Mutex::new(None)))
    .setup(|app| {
      let backend_state = app.state::<BackendProcess>();
      spawn_backend(app.handle(), backend_state)?;
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
