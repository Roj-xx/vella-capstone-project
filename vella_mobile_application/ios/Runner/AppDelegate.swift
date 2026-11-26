import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate, UIDocumentPickerDelegate {
  private var certificateExport: (directory: URL, result: FlutterResult)?

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    GeneratedPluginRegistrant.register(with: self)
    if let registrar = registrar(forPlugin: "GalloonerCertificateExport") {
      let channel = FlutterMethodChannel(
        name: "vella/gallooner_certificate", binaryMessenger: registrar.messenger())
      channel.setMethodCallHandler { [weak self] call, result in
        guard call.method == "save" else {
          result(FlutterMethodNotImplemented)
          return
        }
        self?.exportCertificate(call.arguments, result: result)
      }
    }
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  private func exportCertificate(_ arguments: Any?, result: @escaping FlutterResult) {
    guard certificateExport == nil,
      let args = arguments as? [String: Any],
      let name = args["name"] as? String,
      let bytes = args["bytes"] as? FlutterStandardTypedData,
      var presenter = window?.rootViewController
    else {
      result(FlutterError(code: "save_unavailable", message: "Cannot start certificate export", details: nil))
      return
    }
    while let presented = presenter.presentedViewController { presenter = presented }

    let files = FileManager.default
    let directory = files.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    let file = directory.appendingPathComponent(name)
    do {
      try files.createDirectory(at: directory, withIntermediateDirectories: false)
      try bytes.data.write(to: file, options: .atomic)
    } catch {
      try? files.removeItem(at: directory)
      result(FlutterError(code: "save_failed", message: "Cannot write the certificate", details: nil))
      return
    }

    certificateExport = (directory, result)
    let picker: UIDocumentPickerViewController
    if #available(iOS 14.0, *) {
      picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
    } else {
      picker = UIDocumentPickerViewController(url: file, in: .exportToService)
    }
    picker.delegate = self
    presenter.present(picker, animated: true)
  }

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    finishCertificateExport(saved: !urls.isEmpty)
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    finishCertificateExport(saved: false)
  }

  private func finishCertificateExport(saved: Bool) {
    guard let export = certificateExport else { return }
    certificateExport = nil
    try? FileManager.default.removeItem(at: export.directory)
    export.result(saved)
  }
}
