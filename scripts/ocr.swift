import Foundation
import Vision
import AppKit

// Apple's Vision text recogniser — already on the machine, and far better than
// tesseract on a rough mid-century scan. Used for TRIAGE, not transcription:
// good enough to find which page talks about trousers, not good enough to quote.
let args = CommandLine.arguments
guard args.count > 1 else { print("usage: ocr <image>..."); exit(1) }

for path in args.dropFirst() {
    guard let img = NSImage(contentsOfFile: path),
          let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
        FileHandle.standardError.write("cannot read \(path)\n".data(using: .utf8)!)
        continue
    }
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = true
    req.recognitionLanguages = ["en-GB", "en-US"]
    try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
    let lines = (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    print("=== \(path)")
    print(lines.joined(separator: "\n"))
}
