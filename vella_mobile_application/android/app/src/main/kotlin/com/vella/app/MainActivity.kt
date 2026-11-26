package com.vella.app

import android.app.Activity
import android.content.Intent
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.IOException

class MainActivity : FlutterActivity() {
    private var certificateSave: Pair<ByteArray, MethodChannel.Result>? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "vella/gallooner_certificate")
            .setMethodCallHandler { call, result ->
                if (call.method != "save") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val name = call.argument<String>("name")
                val mimeType = call.argument<String>("mimeType")
                val bytes = call.argument<ByteArray>("bytes")
                if (name == null || mimeType == null || bytes == null || certificateSave != null) {
                    result.error("save_unavailable", "Cannot start certificate export", null)
                    return@setMethodCallHandler
                }
                val picker = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = mimeType
                    putExtra(Intent.EXTRA_TITLE, name)
                }
                certificateSave = bytes to result
                try {
                    startActivityForResult(picker, CERTIFICATE_REQUEST)
                } catch (_: Exception) {
                    certificateSave = null
                    result.error("save_unavailable", "Cannot open the file picker", null)
                }
            }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != CERTIFICATE_REQUEST) return
        val (bytes, result) = certificateSave ?: return
        certificateSave = null
        val destination = data?.data
        if (resultCode != Activity.RESULT_OK || destination == null) {
            result.success(false)
            return
        }
        try {
            val output = contentResolver.openOutputStream(destination)
                ?: throw IOException("Cannot open certificate destination")
            output.use { it.write(bytes) }
            result.success(true)
        } catch (_: Exception) {
            result.error("save_failed", "Cannot write the certificate", null)
        }
    }

    companion object {
        private const val CERTIFICATE_REQUEST = 8112
    }
}
