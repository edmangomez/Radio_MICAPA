// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "RadioMICAPA",
    platforms: [
        .iOS(.v17)
    ],
    products: [
        .library(
            name: "RadioMICAPA",
            targets: ["RadioMICAPA"]
        )
    ],
    targets: [
        .target(
            name: "RadioMICAPA"
        )
    ]
)
