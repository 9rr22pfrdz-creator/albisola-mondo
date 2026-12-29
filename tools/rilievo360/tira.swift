import AVFoundation
import CoreImage
import ImageIO
import UniformTypeIdentifiers
// uso: tira video uscita_prefisso elenco.txt (numeri di fotogramma): salva i due occhi interi in JPEG
let A = CommandLine.arguments, asset = AVURLAsset(url: URL(fileURLWithPath: A[1]))
let voglio = Set(try! String(contentsOfFile: A[3], encoding: .utf8).split(whereSeparator: { $0 == "\n" || $0 == " " }).map { Int($0)! })
let sem = DispatchSemaphore(value: 0)
Task {
  let tracce = try await asset.loadTracks(withMediaType: .video), fps = 30000.0 / 1001.0
  await withTaskGroup(of: Void.self) { gr in
    for (k, tr) in tracce.enumerated().prefix(2) { gr.addTask {
      let ctx = CIContext(); let R = try! AVAssetReader(asset: asset), O = AVAssetReaderTrackOutput(track: tr, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange])
      O.alwaysCopiesSampleData = false; R.add(O); R.startReading(); var c = 0
      while let s = O.copyNextSampleBuffer() { autoreleasepool {
        let n = Int((CMSampleBufferGetPresentationTimeStamp(s).seconds * fps).rounded()); if !voglio.contains(n) { return }
        guard let b = CMSampleBufferGetImageBuffer(s) else { return }; let i = CIImage(cvPixelBuffer: b), g = ctx.createCGImage(i, from: i.extent)!
        let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: "\(A[2])_\(k)_\(n).jpg") as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
        CGImageDestinationAddImage(d, g, [kCGImageDestinationLossyCompressionQuality: 0.88] as CFDictionary); CGImageDestinationFinalize(d); c += 1 } }
      print(A[2], "occhio", k, "salvati", c, R.status == .failed ? "ERRORE \(String(describing: R.error))" : "")
    } }
  }
  sem.signal()
}
sem.wait()
