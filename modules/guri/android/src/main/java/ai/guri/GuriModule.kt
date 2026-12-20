package ai.guri

import android.content.Intent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GuriModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Guri")
    Function("status") { GuriService.state }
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
