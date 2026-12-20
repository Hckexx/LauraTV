package expo.modules.ltpip

import android.app.PictureInPictureParams
import android.content.pm.PackageManager
import android.os.Build
import android.util.Rational
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Picture-in-picture for the fullscreen player. On Android 12+ the activity can enter PiP by itself when the
 * user leaves the app (home gesture / button), as long as auto-enter is switched on. JS switches it on only
 * while the video is fullscreen, so PiP never shows the app's own screens.
 */
class LtPipModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LtPip")

    Function("isSupported") {
      Build.VERSION.SDK_INT >= 31 &&
        (appContext.reactContext?.packageManager?.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE) == true)
    }

    Function("setAutoEnter") { enabled: Boolean ->
      val activity = appContext.currentActivity
      if (activity == null || Build.VERSION.SDK_INT < 31) {
        false
      } else {
        try {
          val params = PictureInPictureParams.Builder()
            .setAspectRatio(Rational(16, 9))
            .setAutoEnterEnabled(enabled)
            .build()
          activity.setPictureInPictureParams(params)
          true
        } catch (e: Throwable) {
          false
        }
      }
    }
  }
}
