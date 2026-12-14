import AppKit
import Foundation
import PDFKit

let arguments = CommandLine.arguments
guard arguments.count == 3,
       let document = PDFDocument(url: URL(fileURLWithPath: arguments[1])) else {
    fputs("Could not open PDF\n", stderr)
    exit(1)
}
for index in 0..<document.pageCount {
    guard let page = document.page(at: index) else { exit(1) }
    print(page.string ?? "")
    let bounds = page.bounds(for: .mediaBox)
    let image = page.thumbnail(of: NSSize(width: bounds.width * 2, height: bounds.height * 2), for: .mediaBox)
    guard let tiff = image.tiffRepresentation,
          let bitmap = NSBitmapImageRep(data: tiff),
          let png = bitmap.representation(using: .png, properties: [:]) else { exit(1) }
    try png.write(to: URL(fileURLWithPath: "\(arguments[2])-\(index + 1).png"))
}
