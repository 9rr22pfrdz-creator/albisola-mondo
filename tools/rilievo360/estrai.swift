import AVFoundation
import CoreImage
import CoreText
import ImageIO
import UniformTypeIdentifiers
// uso: estrai foglio file traccia inizio passo quanti colonne lato uscita | estrai foto file traccia n x y w h lato uscita
let A = CommandLine.arguments, modo = A[1], asset = AVURLAsset(url: URL(fileURLWithPath: A[2]))
let sem = DispatchSemaphore(value: 0)
func salva(_ c: CGImage, _ p: String) { let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: p) as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!; CGImageDestinationAddImage(d, c, [kCGImageDestinationLossyCompressionQuality: 0.85] as CFDictionary); CGImageDestinationFinalize(d) }
Task {
  let tr = try await asset.loadTracks(withMediaType: .video)[Int(A[3])!], fps = 30000.0 / 1001.0, ctx = CIContext()
  let out0 = Int(A[4])!
  let R = try AVAssetReader(asset: asset), O = AVAssetReaderTrackOutput(track: tr, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange])
  O.alwaysCopiesSampleData = false; R.add(O)
  if modo == "foglio" {
    let passo = Int(A[5])!, q = Int(A[6])!, col = Int(A[7])!, L = Int(A[8])!, rig = (q + col - 1) / col
    R.timeRange = CMTimeRange(start: CMTime(value: Int64(Double(out0) * 1001), timescale: 30000), end: CMTime(value: Int64((out0 + passo * q)) * 1001, timescale: 30000)); R.startReading()
    let g = CGContext(data: nil, width: col * L, height: rig * L, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    while let s = O.copyNextSampleBuffer() { let t = CMSampleBufferGetPresentationTimeStamp(s).seconds; let n = Int((t * fps).rounded()); if n < out0 || (n - out0) % passo != 0 { continue }
      let k = (n - out0) / passo; if k >= q { break }; guard let b = CMSampleBufferGetImageBuffer(s) else { continue }
      let i = CIImage(cvPixelBuffer: b), f = CGFloat(L) / i.extent.width, c = ctx.createCGImage(i.transformed(by: .init(scaleX: f, y: f)), from: CGRect(x: 0, y: 0, width: L, height: L))!
      let r = CGRect(x: (k % col) * L, y: (rig - 1 - k / col) * L, width: L, height: L); g.draw(c, in: r)
      let a = CTLineCreateWithAttributedString(NSAttributedString(string: "\(n)", attributes: [.init(kCTFontAttributeName as String): CTFontCreateWithName("Helvetica-Bold" as CFString, 22, nil), .init(kCTForegroundColorAttributeName as String): CGColor(red: 1, green: 0.9, blue: 0, alpha: 1)])); g.textPosition = CGPoint(x: r.minX + 4, y: r.maxY - 22); CTLineDraw(a, g) }
    salva(g.makeImage()!, A[9])
  } else {
    let v = A[5...9].map { Double($0)! }
    R.timeRange = CMTimeRange(start: CMTime(value: Int64(out0) * 1001, timescale: 30000), duration: CMTime(value: 1001, timescale: 30000)); R.startReading()
    while let s = O.copyNextSampleBuffer() { let t = CMSampleBufferGetPresentationTimeStamp(s).seconds; if Int((t * fps).rounded()) != out0 { continue }; guard let b = CMSampleBufferGetImageBuffer(s) else { continue }
      let i = CIImage(cvPixelBuffer: b), H = i.extent.height, f = v[4] / v[2]
      let r = i.cropped(to: CGRect(x: v[0], y: H - v[1] - v[3], width: v[2], height: v[3])).transformed(by: .init(scaleX: f, y: f)); salva(ctx.createCGImage(r, from: r.extent.integral)!, A[10]); break }
  }
  if R.status == .failed { print("errore", R.error as Any) }
  sem.signal()
}
sem.wait()
