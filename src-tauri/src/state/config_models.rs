use crate::commands::NotificationKind;
use crate::models::download::{
  AudioFormat, AudioPostprocessPreset, TranscodePolicy, VideoContainer, VideoPostprocessMode,
  VideoPostprocessPreset,
};
use serde::{Deserialize, Serialize};
use std::thread;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct AppearanceSettings {
  pub theme: String,
  pub language: String,
  pub expanded_options: String,
}

impl Default for AppearanceSettings {
  fn default() -> Self {
    Self {
      theme: "system".into(),
      language: "system".into(),
      expanded_options: "none".into(),
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct AuthSettings {
  pub cookie_file: Option<String>,
  pub cookie_browser: String,
}

impl Default for AuthSettings {
  fn default() -> Self {
    Self {
      cookie_file: None,
      cookie_browser: "none".into(),
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct NetworkSettings {
  pub enable_proxy: Option<bool>,
  pub proxy: Option<String>,
  pub impersonate: String,
  pub extractor_args: String,
}

impl Default for NetworkSettings {
  fn default() -> Self {
    Self {
      enable_proxy: None,
      proxy: None,
      impersonate: "none".into(),
      extractor_args: String::new(),
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct InputSettings {
  pub auto_fill_clipboard: bool,
  pub prefer_video_in_mixed_links: bool,
  pub global_shortcuts: bool,
}

impl Default for InputSettings {
  fn default() -> Self {
    Self {
      auto_fill_clipboard: true,
      prefer_video_in_mixed_links: false,
      global_shortcuts: true,
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoOutputSettings {
  pub container: VideoContainer,
  pub policy: TranscodePolicy,
  pub postprocess_preset: VideoPostprocessPreset,
  pub custom_postprocess_mode: VideoPostprocessMode,
  pub postprocess_args: String,
  #[serde(default)]
  pub uniqueness: UniquenessSettings,
}

impl Default for VideoOutputSettings {
  fn default() -> Self {
    Self {
      policy: TranscodePolicy::AllowReencode,
      container: VideoContainer::Mp4,
      postprocess_preset: VideoPostprocessPreset::None,
      custom_postprocess_mode: VideoPostprocessMode::Remux,
      postprocess_args: String::new(),
      uniqueness: UniquenessSettings::default(),
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct UniquenessSettings {
  pub enabled: bool,
  pub flip_horizontal: bool,
  pub auto_crop: bool,
  pub crop_mode: String,
  pub watermark_text: String,
  pub ai_captions: bool,
  pub hormozi_captions: bool,
  pub caption_preset: String,
  pub hook_banner_enabled: bool,
  pub ai_metadata: bool,
  pub caption_provider: String,
  pub ai_shorts_mode: bool,
  pub num_shorts: usize,
  pub dubbing_enabled: bool,
  pub target_language: String,
  pub voice_clone_id: String,
  pub split_screen_enabled: bool,
  pub split_screen_video_path: String,
  pub micro_speed_enabled: bool,
  pub ai_hook_rewriting: bool,
  pub background_audio_enabled: bool,
  pub background_audio_path: String,
  pub auto_post_enabled: bool,
  pub auto_queue_publish: bool,
  pub publish_platforms: Vec<String>,
  pub drip_interval_hours: u32,
}

impl Default for UniquenessSettings {
  fn default() -> Self {
    Self {
      enabled: false,
      flip_horizontal: false,
      auto_crop: true,
      crop_mode: "crop".into(),
      watermark_text: String::new(),
      ai_captions: true,
      hormozi_captions: true,
      caption_preset: "hormozi".into(),
      hook_banner_enabled: true,
      ai_metadata: true,
      caption_provider: "gemini".into(),
      ai_shorts_mode: false,
      num_shorts: 3,
      dubbing_enabled: false,
      target_language: "en-US".into(),
      voice_clone_id: String::new(),
      split_screen_enabled: false,
      split_screen_video_path: String::new(),
      micro_speed_enabled: false,
      ai_hook_rewriting: false,
      background_audio_enabled: false,
      background_audio_path: String::new(),
      auto_post_enabled: false,
      auto_queue_publish: true,
      publish_platforms: vec!["youtube".into(), "tiktok".into(), "instagram".into()],
      drip_interval_hours: 4,
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AudioOutputSettings {
  pub format: AudioFormat,
  pub policy: TranscodePolicy,
  pub postprocess_preset: AudioPostprocessPreset,
  pub postprocess_args: String,
}

impl Default for AudioOutputSettings {
  fn default() -> Self {
    Self {
      policy: TranscodePolicy::AllowReencode,
      format: AudioFormat::Mp3,
      postprocess_preset: AudioPostprocessPreset::None,
      postprocess_args: String::new(),
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct OutputSettings {
  pub video: VideoOutputSettings,
  pub audio: AudioOutputSettings,
  pub add_metadata: bool,
  pub add_thumbnail: bool,
  pub save_thumbnail: bool,
  pub precise_cuts: bool,
  pub download_dir: Option<String>,
  pub file_name_template: String,
  pub audio_file_name_template: String,
  pub restrict_filenames: bool,
}

impl Default for OutputSettings {
  fn default() -> Self {
    Self {
      video: VideoOutputSettings::default(),
      audio: AudioOutputSettings::default(),
      add_metadata: true,
      add_thumbnail: true,
      save_thumbnail: false,
      precise_cuts: false,
      download_dir: None,
      file_name_template: "%(title).200s-(%(height)sp%(fps).0d).%(ext)s".into(),
      audio_file_name_template: "%(title).200s-(%(abr)dk).%(ext)s".into(),
      restrict_filenames: false,
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PerformanceSettings {
  pub max_concurrency: usize,
  pub split_playlist_threshold: usize,
  pub auto_load_size: bool,
}

impl Default for PerformanceSettings {
  fn default() -> Self {
    Self {
      max_concurrency: thread::available_parallelism()
        .map(|n| n.get().div_ceil(2))
        .unwrap_or(1),
      split_playlist_threshold: 50,
      auto_load_size: true,
    }
  }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct SponsorBlockSettings {
  pub api_url: Option<String>,
  pub remove_parts: Vec<String>,
  pub mark_parts: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct SubtitleSettings {
  pub enabled: bool,
  pub include_auto_generated: bool,
  pub languages: Vec<String>,
  pub format_preference: Vec<String>,
  pub embed_subtitles: bool,
}

impl Default for SubtitleSettings {
  fn default() -> Self {
    Self {
      enabled: false,
      include_auto_generated: false,
      languages: vec!["en".into()],
      embed_subtitles: true,
      format_preference: vec![
        "srt".into(),
        "vtt".into(),
        "ass".into(),
        "ttml".into(),
        "json3".into(),
      ],
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct UpdateSettings {
  pub update_binaries: bool,
  pub update_app: bool,
}

impl Default for UpdateSettings {
  fn default() -> Self {
    Self {
      update_binaries: true,
      update_app: true,
    }
  }
}

#[derive(Debug, Clone, Copy, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CloseBehavior {
  Exit,
  Hide,
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct SystemConfig {
  pub tray_enabled: bool,
  pub auto_start_enabled: bool,
  pub auto_start_minimised: bool,
  pub close_behavior: CloseBehavior,
}

impl Default for SystemConfig {
  fn default() -> Self {
    #[cfg(target_os = "windows")]
    {
      Self {
        tray_enabled: false,
        auto_start_enabled: false,
        auto_start_minimised: false,
        close_behavior: CloseBehavior::Exit,
      }
    }

    #[cfg(target_os = "macos")]
    {
      Self {
        tray_enabled: false,
        auto_start_enabled: false,
        auto_start_minimised: false,
        close_behavior: CloseBehavior::Hide,
      }
    }

    #[cfg(target_os = "linux")]
    {
      Self {
        tray_enabled: false,
        auto_start_enabled: false,
        auto_start_minimised: false,
        close_behavior: CloseBehavior::Exit,
      }
    }
  }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum NotificationBehavior {
  Always,
  OnBackground,
  Never,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct NotificationConfig {
  pub notification_behavior: NotificationBehavior,
  pub disabled_notifications: Vec<NotificationKind>,
}

impl Default for NotificationConfig {
  fn default() -> Self {
    Self {
      notification_behavior: NotificationBehavior::Never,
      disabled_notifications: vec![],
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct AiSettings {
  pub openai_api_key: String,
  pub groq_api_key: String,
  pub deepseek_api_key: String,
  pub gemini_api_key: String,
  pub caption_style: String,
  pub voxcpm_api_url: String,
}

impl Default for AiSettings {
  fn default() -> Self {
    Self {
      openai_api_key: String::new(),
      groq_api_key: String::new(),
      deepseek_api_key: String::new(),
      gemini_api_key: String::new(),
      caption_style:
        "Alignment=10,FontSize=20,PrimaryColour=&H00FFFF,OutlineColour=&H000000,BorderStyle=3"
          .into(),
      voxcpm_api_url: "http://localhost:8000".into(),
    }
  }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Config {
  pub appearance: AppearanceSettings,
  pub auth: AuthSettings,
  pub network: NetworkSettings,
  pub input: InputSettings,
  pub output: OutputSettings,
  pub performance: PerformanceSettings,
  pub sponsor_block: SponsorBlockSettings,
  pub subtitles: SubtitleSettings,
  pub update: UpdateSettings,
  pub system: SystemConfig,
  pub notifications: NotificationConfig,
  pub ai: AiSettings,
}
