import SwiftUI

enum MICAPAColor {
    static let navy = Color(red: 11 / 255, green: 20 / 255, blue: 38 / 255)
    static let navyElevated = Color(red: 19 / 255, green: 34 / 255, blue: 62 / 255)
    static let royalBlue = Color(red: 11 / 255, green: 59 / 255, blue: 140 / 255)
    static let royalBlueLight = Color(red: 13 / 255, green: 75 / 255, blue: 168 / 255)
    static let softBlue = Color(red: 232 / 255, green: 240 / 255, blue: 252 / 255)
    static let blue = Color(red: 0 / 255, green: 85 / 255, blue: 164 / 255)
    static let amber = Color(red: 245 / 255, green: 158 / 255, blue: 11 / 255)
    static let orange = Color(red: 240 / 255, green: 110 / 255, blue: 0 / 255)
    static let canvas = Color(red: 242 / 255, green: 246 / 255, blue: 252 / 255)
    static let cream = Color(red: 253 / 255, green: 251 / 255, blue: 247 / 255)
    static let white = Color.white
    static let border = Color(red: 228 / 255, green: 236 / 255, blue: 247 / 255)
    static let divider = Color(red: 236 / 255, green: 241 / 255, blue: 248 / 255)
    static let cardShadow = Color(red: 11 / 255, green: 59 / 255, blue: 140 / 255).opacity(0.08)
    static let mutedText = Color(red: 71 / 255, green: 85 / 255, blue: 105 / 255)
}

struct MICAPACanvasBackground: View {
    var body: some View {
        ZStack {
            MICAPAColor.canvas
            Circle()
                .fill(Color(red: 229 / 255, green: 238 / 255, blue: 249 / 255).opacity(0.65))
                .frame(width: 340, height: 340)
                .offset(x: -130, y: -260)
            RoundedRectangle(cornerRadius: 64)
                .fill(Color(red: 229 / 255, green: 238 / 255, blue: 249 / 255).opacity(0.5))
                .frame(width: 320, height: 320)
                .rotationEffect(.degrees(22))
                .offset(x: 150, y: 240)
        }
        .ignoresSafeArea()
    }
}

struct MICAPAHeaderCard: View {
    let title: String
    let subtitle: String?
    let onBellTap: () -> Void

    init(title: String, subtitle: String? = nil, onBellTap: @escaping () -> Void) {
        self.title = title
        self.subtitle = subtitle
        self.onBellTap = onBellTap
    }

    var body: some View {
        HStack(spacing: 0) {
            MICAPAColor.orange
                .frame(width: 4)

            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.subheadline.weight(.heavy))
                        .foregroundStyle(MICAPAColor.royalBlue)
                        .tracking(0.4)
                    if let subtitle, !subtitle.isEmpty {
                        Text(subtitle)
                            .font(.caption)
                            .foregroundStyle(MICAPAColor.mutedText)
                            .lineLimit(1)
                    }
                }

                Spacer()

                NotificationBellButton(style: .lightCard, action: onBellTap)
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 12)
        }
        .background(MICAPAColor.white)
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(
            RoundedRectangle(cornerRadius: 18)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
        .shadow(color: MICAPAColor.cardShadow, radius: 12, x: 0, y: 5)
    }
}

struct CategoryStyle: Sendable {
    let accent: Color
    let softBg: Color
    let border: Color
    let text: Color
    let icon: String
    let label: String
    let shortLabel: String

    static func forKey(_ raw: String?) -> CategoryStyle {
        switch raw {
        case "EVENT":
            return CategoryStyle(
                accent: Color(red: 0 / 255, green: 85 / 255, blue: 164 / 255),
                softBg: Color(red: 219 / 255, green: 234 / 255, blue: 254 / 255),
                border: Color(red: 147 / 255, green: 197 / 255, blue: 253 / 255),
                text: Color(red: 0 / 255, green: 85 / 255, blue: 164 / 255),
                icon: "calendar",
                label: "Evento",
                shortLabel: "Evento"
            )
        case "WEEKLY_ACTIVITY":
            return CategoryStyle(
                accent: Color(red: 4 / 255, green: 120 / 255, blue: 87 / 255),
                softBg: Color(red: 209 / 255, green: 250 / 255, blue: 229 / 255),
                border: Color(red: 110 / 255, green: 231 / 255, blue: 183 / 255),
                text: Color(red: 4 / 255, green: 120 / 255, blue: 87 / 255),
                icon: "repeat",
                label: "Actividad semanal",
                shortLabel: "Actividad"
            )
        case "NOTICE":
            return CategoryStyle(
                accent: Color(red: 217 / 255, green: 119 / 255, blue: 6 / 255),
                softBg: Color(red: 254 / 255, green: 243 / 255, blue: 199 / 255),
                border: Color(red: 252 / 255, green: 211 / 255, blue: 77 / 255),
                text: Color(red: 180 / 255, green: 83 / 255, blue: 9 / 255),
                icon: "megaphone.fill",
                label: "Aviso",
                shortLabel: "Aviso"
            )
        case "MESSAGE":
            return CategoryStyle(
                accent: Color(red: 109 / 255, green: 40 / 255, blue: 217 / 255),
                softBg: Color(red: 237 / 255, green: 233 / 255, blue: 254 / 255),
                border: Color(red: 196 / 255, green: 181 / 255, blue: 253 / 255),
                text: Color(red: 109 / 255, green: 40 / 255, blue: 217 / 255),
                icon: "book.fill",
                label: "Mensaje del Pastor",
                shortLabel: "Mensaje"
            )
        default:
            return CategoryStyle(
                accent: Color(red: 51 / 255, green: 65 / 255, blue: 85 / 255),
                softBg: Color(red: 226 / 255, green: 232 / 255, blue: 240 / 255),
                border: Color(red: 203 / 255, green: 213 / 255, blue: 225 / 255),
                text: Color(red: 51 / 255, green: 65 / 255, blue: 85 / 255),
                icon: "bell.fill",
                label: "Notificación Push",
                shortLabel: "Push"
            )
        }
    }
}
