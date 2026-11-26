import 'dart:io';

import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

Future<bool> saveGalloonerFile(
  String name,
  String mimeType,
  Uint8List bytes,
) async {
  if (Platform.isAndroid || Platform.isIOS) {
    const channel = MethodChannel('vella/gallooner_certificate');
    return await channel.invokeMethod<bool>('save', {
          'name': name,
          'mimeType': mimeType,
          'bytes': bytes,
        }) ??
        false;
  }

  final directory = await getDownloadsDirectory();
  if (directory == null) throw FileSystemException('Downloads is unavailable');
  await directory.create(recursive: true);
  final staging = await directory.createTemp('.vella-certificate-');
  final file = File.fromUri(staging.uri.resolve(name));
  try {
    await file.writeAsBytes(bytes, flush: true);
    await file.rename(File.fromUri(directory.uri.resolve(name)).path);
    return true;
  } finally {
    if (await file.exists()) await file.delete();
    await staging.delete();
  }
}
