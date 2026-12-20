package ai.guri

import android.content.Intent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GuriModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Guri")
    Function("status") { GuriService.state }
    Function("diagnostics") {
      mapOf("state" to GuriService.state, "detail" to GuriService.detail,
        "heard" to GuriService.lastHeard, "level" to GuriService.level)
    }
    Function("ttsSettings") {
      val activity = requireNotNull(appContext.currentActivity)
      try { activity.startActivity(Intent("com.android.settings.TTS_SETTINGS")) }
      catch (e: Exception) { activity.startActivity(Intent(android.provider.Settings.ACTION_SETTINGS)) }
    }
    Function("enable") { enabled: Boolean ->
      val activity = requireNotNull(appContext.currentActivity)
      val intent = Intent(activity, GuriService::class.java)
      if (!enabled) activity.stopService(intent)
      else if (android.os.Build.VERSION.SDK_INT >= 26) activity.startForegroundService(intent)
      else activity.startService(intent)
      true
    }
  }
}
