// 仅在 release 模式下隐藏控制台，debug 模式显示以便调试
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{collections::HashMap, fs, sync::Mutex};
use tauri::api::process::{CommandChild, CommandEvent};
use tauri::{Manager, State};

struct BackendProcess(Mutex<Option<CommandChild>>);

fn load_backend_env(handle: &tauri::AppHandle) -> Option<HashMap<String, String>> {
  let mut vars = HashMap::new();

  // Get EXE directory for portable version
  let exe_dir = std::env::current_exe()
    .ok()
    .and_then(|p| p.parent().map(|p| p.to_path_buf()));
  
  // Try portable version path first
  let env_path = if let Some(ref exe_dir) = exe_dir {
    let portable_env = exe_dir.join("backend").join(".env");
    if portable_env.exists() {
      println!("[tauri] found .env in portable location: {:?}", portable_env);
      Some(portable_env)
    } else {
      // Try resource paths
      handle.path_resolver().resolve_resource("bin/backend/.env")
        .or_else(|| handle.path_resolver().resolve_resource("../backend/.env"))
        .or_else(|| handle.path_resolver().resolve_resource("backend/.env"))
    }
  } else {
    handle.path_resolver().resolve_resource("bin/backend/.env")
      .or_else(|| handle.path_resolver().resolve_resource("../backend/.env"))
      .or_else(|| handle.path_resolver().resolve_resource("backend/.env"))
  };
  
  if let Some(env_path) = env_path {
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
          let value = value.trim().trim_matches(['"', '"']);
          vars.insert(key.to_string(), value.to_string());
        }
      }
    }
  } else {
    println!("[tauri:warning] .env file not found in any location");
  }

  // Try portable Prisma engine path first
  let engine_path = if let Some(ref exe_dir) = exe_dir {
    let portable_engine = exe_dir.join("backend").join("node_modules").join(".prisma").join("client").join("query_engine-windows.dll.node");
    if portable_engine.exists() {
      println!("[tauri] found prisma engine in portable location: {:?}", portable_engine);
      Some(portable_engine)
    } else {
      // Try resource paths
      handle.path_resolver().resolve_resource("bin/backend/node_modules/.prisma/client/query_engine-windows.dll.node")
        .or_else(|| handle.path_resolver().resolve_resource("../backend/node_modules/.prisma/client/query_engine-windows.dll.node"))
        .or_else(|| handle.path_resolver().resolve_resource("backend/node_modules/.prisma/client/query_engine-windows.dll.node"))
    }
  } else {
    handle.path_resolver().resolve_resource("bin/backend/node_modules/.prisma/client/query_engine-windows.dll.node")
      .or_else(|| handle.path_resolver().resolve_resource("../backend/node_modules/.prisma/client/query_engine-windows.dll.node"))
      .or_else(|| handle.path_resolver().resolve_resource("backend/node_modules/.prisma/client/query_engine-windows.dll.node"))
  };
  
  if let Some(engine_path) = engine_path {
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
  println!("[tauri] attempting to spawn backend...");
  
  // Get EXE directory
  let exe_dir = std::env::current_exe()
    .ok()
    .and_then(|p| p.parent().map(|p| p.to_path_buf()));
  
  // Try to find backend script in multiple locations
  let backend_script = if let Some(ref exe_dir) = exe_dir {
    // Try portable version path: exe_dir/backend/index.cjs
    let portable_path = exe_dir.join("backend").join("index.cjs");
    if portable_path.exists() {
      println!("[tauri] found backend in portable location: {:?}", portable_path);
      Some(portable_path)
    } else {
      // Try resource path for development/bundled version
      handle.path_resolver()
        .resolve_resource("bin/backend/index.cjs")
        .or_else(|| handle.path_resolver().resolve_resource("../backend/index.cjs"))
    }
  } else {
    // Fallback to resource resolver
    handle.path_resolver()
      .resolve_resource("bin/backend/index.cjs")
      .or_else(|| handle.path_resolver().resolve_resource("../backend/index.cjs"))
  };
  
  if backend_script.is_none() {
    eprintln!("[tauri:error] backend script not found in any expected location");
    return Err(tauri::Error::PathNotAllowed("backend script not found".into()));
  }
  
  let backend_script = backend_script.unwrap();

  // Convert Windows UNC/extended-length path to regular path for Node.js
  let script_path_str = backend_script.to_string_lossy().to_string();
  let script_path = if script_path_str.starts_with("\\\\?\\\\UNC\\") {
    // UNC path: \\?\UNC\server\share -> \\server\share
    script_path_str.replace("\\\\.\\?\\\\.\\UNC\\\\", "\\\\")
  } else if script_path_str.starts_with("\\\\.\\?\\\\") {
    // Extended-length path: \\?\C:\path -> C:\path
    script_path_str[4..].to_string()
  } else {
    script_path_str
  };

  println!("[tauri] starting backend from {:?}", script_path);

  // Try to use bundled Node.js first, fallback to system node
  let node_exe = handle
    .path_resolver()
    .resolve_resource("../node/node.exe")
    .and_then(|p| if p.exists() { Some(p) } else { None });

  let mut command = if let Some(node_path) = node_exe {
    println!("[tauri] using bundled Node.js at {:?}", node_path);
    tauri::api::process::Command::new(node_path.to_string_lossy().to_string())
  } else {
    println!("[tauri] using system Node.js");
    tauri::api::process::Command::new("node")
  };
  
  command = command.args(&[script_path]);
  
  if let Some(envs) = load_backend_env(&handle) {
    println!("[tauri] loaded {} environment variables", envs.len());
    command = command.envs(envs);
  } else {
    println!("[tauri:warning] no .env file found for backend");
  }
  
  println!("[tauri] spawning backend process...");
  let (mut rx, child) = command
    .spawn()
    .expect("failed to start backend with node");

  println!("[tauri] backend process spawned successfully");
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
