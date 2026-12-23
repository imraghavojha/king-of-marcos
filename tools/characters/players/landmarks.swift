// swift landmarks.swift photo... : prints one JSON line per photo with the facial landmarks macOS finds. Nothing leaves this machine.
import AppKit
import Vision

for path in CommandLine.arguments.dropFirst() {
  guard let image = NSImage(contentsOfFile: path), let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
  let request = VNDetectFaceLandmarksRequest()
  request.constellation = .constellation76Points
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([request])
  guard let face = (request.results ?? []).max(by: { $0.boundingBox.width < $1.boundingBox.width }), let marks = face.landmarks else { continue }
  let size = CGSize(width: cg.width, height: cg.height)
  var out: [String: Any] = ["file": (path as NSString).lastPathComponent, "size": [cg.width, cg.height]]
  let regions: [(String, VNFaceLandmarkRegion2D?)] = [
    ("contour", marks.faceContour), ("eyeA", marks.leftEye), ("eyeB", marks.rightEye), ("browA", marks.leftEyebrow), ("browB", marks.rightEyebrow),
    ("nose", marks.nose), ("noseCrest", marks.noseCrest), ("median", marks.medianLine), ("outerLips", marks.outerLips), ("innerLips", marks.innerLips),
    ("pupilA", marks.leftPupil), ("pupilB", marks.rightPupil)]
  for (name, region) in regions { out[name] = region?.pointsInImage(imageSize: size).map { [Double($0.x), Double(size.height - $0.y)] } ?? [] }
  out["yaw"] = face.yaw?.doubleValue ?? 0; out["roll"] = face.roll?.doubleValue ?? 0; out["pitch"] = face.pitch?.doubleValue ?? 0
  if let data = try? JSONSerialization.data(withJSONObject: out), let text = String(data: data, encoding: .utf8) { print(text) }
}
