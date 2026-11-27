import SwiftUI

struct ProfileTabView: View {
    @Environment(AuthManager.self) private var auth
    @Environment(RadioAudioManager.self) private var audio
    @Environment(NotificationManager.self) private var notifications
    @Environment(\.openURL) private var openURL

    @State private var isRegister = false
    @State private var name = ""
    @State private var phone = ""
    @State private var email = ""
    @State private var password = ""
    @State private var serverURL = APIClient.shared.baseURLString
    @State private var isEditingServer = false
    @State private var serverReachable: Bool?
    @State private var testingServer = false
    @State private var serverStatus: String?
    @State private var feedback: String?
    @State private var errorMessage: String?
    @State private var submitting = false
    @State private var showDeleteConfirm = false
    @State private var showNotifications = false
    @State private var pushTitle = ""
    @State private var pushBody = ""
    @State private var pushCategory = "PUSH"
    @State private var sendingPush = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 14) {
                    contactCard

                    if let feedback {
                        Text(feedback)
                            .font(.footnote)
                            .foregroundStyle(Color(red: 6 / 255, green: 95 / 255, blue: 70 / 255))
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.green.opacity(0.12), in: RoundedRectangle(cornerRadius: 12))
                    }

                    if let errorMessage {
                        Text(errorMessage)
                            .font(.footnote)
                            .foregroundStyle(Color(red: 153 / 255, green: 27 / 255, blue: 27 / 255))
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.red.opacity(0.12), in: RoundedRectangle(cornerRadius: 12))
                    }

                    if auth.isLoading {
                        ProgressView().padding()
                    } else if let user = auth.user {
                        signedInSection(user: user)
                    } else {
                        authFormSection
                    }

                    serverConfigCard
                }
                .padding(16)
                .padding(.bottom, 80)
            }
            .background(MICAPAColor.cream)
            .navigationTitle("Perfil y Contacto")
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(MICAPAColor.navy, for: .navigationBar)
            .toolbarBackground(.visible, for: .navigationBar)
            .toolbarColorScheme(.dark, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    NotificationBellButton {
                        showNotifications = true
                    }
                }
            }
        }
        .sheet(isPresented: $showNotifications) {
            NotificationsSheetView()
        }
        .alert("Eliminar mi cuenta", isPresented: $showDeleteConfirm) {
            Button("Cancelar", role: .cancel) {}
            Button("Eliminar permanentemente", role: .destructive) {
                Task { await performDeleteAccount() }
            }
        } message: {
            Text("Esta acción borrará tus datos de forma permanente. Podrás seguir escuchando Radio MICAPA sin cuenta.")
        }
    }

    private var contactCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Image(systemName: "dot.radiowaves.left.and.right")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(MICAPAColor.blue)
                    .frame(width: 42, height: 42)
                    .background(
                        Color(red: 219 / 255, green: 234 / 255, blue: 254 / 255),
                        in: RoundedRectangle(cornerRadius: 12)
                    )

                VStack(alignment: .leading, spacing: 2) {
                    Text("Ministerio el Camino de la Palabra")
                        .font(.headline)
                        .foregroundStyle(MICAPAColor.navy)
                    HStack(spacing: 5) {
                        Image(systemName: "mappin.and.ellipse")
                            .font(.caption)
                            .foregroundStyle(MICAPAColor.mutedText)
                        Text(audio.station.address ?? "Comayagua, Honduras")
                            .font(.subheadline)
                            .foregroundStyle(MICAPAColor.mutedText)
                    }
                }
            }

            HStack(spacing: 10) {
                if let wa = audio.station.whatsapp,
                   let waURL = AdActionHelper.buildURL(
                       actionType: "WHATSAPP",
                       actionValue: wa,
                       message: "Hola, escribo desde la app iOS de Radio MICAPA"
                   ) {
                    Button {
                        openURL(waURL)
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: "message.fill")
                                .font(.subheadline.weight(.bold))
                            Text("WhatsApp")
                                .font(.subheadline.weight(.bold))
                        }
                        .foregroundStyle(MICAPAColor.white)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(
                            Color(red: 21 / 255, green: 128 / 255, blue: 61 / 255),
                            in: RoundedRectangle(cornerRadius: 10)
                        )
                    }
                }

                if let tel = audio.station.phone,
                   let telURL = AdActionHelper.buildURL(actionType: "PHONE", actionValue: tel) {
                    Button {
                        openURL(telURL)
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: "phone.fill")
                                .font(.subheadline.weight(.bold))
                            Text("Llamar")
                                .font(.subheadline.weight(.bold))
                        }
                        .foregroundStyle(MICAPAColor.blue)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 10))
                        .overlay(
                            RoundedRectangle(cornerRadius: 10)
                                .stroke(
                                    Color(red: 191 / 255, green: 219 / 255, blue: 254 / 255),
                                    lineWidth: 1
                                )
                        )
                    }
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))
    }

    private func signedInSection(user: PublicUser) -> some View {
        VStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 12) {
                    Image(systemName: "person.fill")
                        .font(.system(size: 18, weight: .bold))
                        .foregroundStyle(MICAPAColor.white)
                        .frame(width: 44, height: 44)
                        .background(MICAPAColor.navy, in: Circle())

                    VStack(alignment: .leading, spacing: 2) {
                        Text(user.name)
                            .font(.headline)
                            .foregroundStyle(MICAPAColor.navy)
                        HStack(spacing: 5) {
                            Image(systemName: "envelope.fill")
                                .font(.caption2)
                                .foregroundStyle(MICAPAColor.mutedText)
                            Text(user.email)
                                .font(.subheadline)
                                .foregroundStyle(MICAPAColor.mutedText)
                        }
                    }
                }

                HStack(spacing: 5) {
                    Image(systemName: "shield.lefthalf.filled")
                        .font(.caption2.weight(.bold))
                    Text("Rol: \(user.role)")
                        .font(.caption.weight(.bold))
                }
                .foregroundStyle(MICAPAColor.blue)
                .padding(.horizontal, 10)
                .padding(.vertical, 4)
                .background(
                    Color(red: 219 / 255, green: 234 / 255, blue: 254 / 255),
                    in: Capsule()
                )

                Button {
                    auth.signOut()
                    feedback = "Sesión cerrada."
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "rectangle.portrait.and.arrow.right")
                            .font(.subheadline.weight(.semibold))
                        Text("Cerrar sesión")
                            .font(.subheadline.weight(.bold))
                    }
                    .foregroundStyle(MICAPAColor.navy)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 10))
                    .overlay(
                        RoundedRectangle(cornerRadius: 10)
                            .stroke(MICAPAColor.border, lineWidth: 1)
                    )
                }
                .padding(.top, 2)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))

            if user.role == "EDITOR" || user.role == "SUPER_ADMIN" {
                quickPushCard
            }

            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 6) {
                    Image(systemName: "exclamationmark.triangle.fill")
                        .font(.subheadline)
                        .foregroundStyle(Color(red: 153 / 255, green: 27 / 255, blue: 27 / 255))
                    Text("Zona de cuenta")
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(Color(red: 153 / 255, green: 27 / 255, blue: 27 / 255))
                }
                Text("Puedes eliminar tu cuenta de oyente en cualquier momento.")
                    .font(.caption)
                    .foregroundStyle(Color(red: 127 / 255, green: 29 / 255, blue: 29 / 255))

                Button(role: .destructive) {
                    showDeleteConfirm = true
                } label: {
                    HStack(spacing: 6) {
                        Image(systemName: "trash.fill")
                            .font(.subheadline.weight(.semibold))
                        Text("Eliminar mi cuenta")
                            .font(.subheadline.weight(.bold))
                    }
                    .foregroundStyle(MICAPAColor.white)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(Color.red, in: RoundedRectangle(cornerRadius: 10))
                }
                .disabled(submitting)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.red.opacity(0.08), in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.red.opacity(0.25), lineWidth: 1))
        }
    }

    private var authFormSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Image(systemName: "person.crop.circle.fill")
                    .font(.system(size: 20, weight: .bold))
                    .foregroundStyle(MICAPAColor.blue)
                    .frame(width: 42, height: 42)
                    .background(
                        Color(red: 219 / 255, green: 234 / 255, blue: 254 / 255),
                        in: RoundedRectangle(cornerRadius: 12)
                    )

                VStack(alignment: .leading, spacing: 2) {
                    Text("Cuenta opcional de oyente")
                        .font(.headline)
                        .foregroundStyle(MICAPAColor.navy)
                    Text("No necesitas iniciar sesión para escuchar la radio ni ver eventos y mensajes.")
                        .font(.caption)
                        .foregroundStyle(MICAPAColor.mutedText)
                }
            }

            HStack(spacing: 8) {
                modeToggleButton(
                    title: "Iniciar sesión",
                    icon: "arrow.right.circle.fill",
                    active: !isRegister
                ) {
                    isRegister = false
                }
                modeToggleButton(
                    title: "Crear cuenta",
                    icon: "person.badge.plus",
                    active: isRegister
                ) {
                    isRegister = true
                }
            }

            if isRegister {
                lightTextField("Nombre completo", text: $name, icon: "person.fill")
                lightTextField("Teléfono (opcional)", text: $phone, icon: "phone.fill", keyboard: .phonePad)
            }

            lightTextField(
                "tu-correo@ejemplo.com",
                text: $email,
                icon: "envelope.fill",
                keyboard: .emailAddress,
                autocapitalize: false
            )
            lightSecureField("Contraseña", text: $password, icon: "lock.fill")

            Button {
                Task { await submitAuth() }
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: isRegister ? "checkmark.circle.fill" : "arrow.right.circle.fill")
                        .font(.subheadline.weight(.bold))
                    Text(submitting ? "Procesando..." : (isRegister ? "Registrarme" : "Ingresar"))
                        .font(.subheadline.weight(.bold))
                }
                .foregroundStyle(MICAPAColor.white)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(MICAPAColor.blue, in: RoundedRectangle(cornerRadius: 10))
            }
            .disabled(submitting)
        }
        .padding(16)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))
    }

    private var serverConfigCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                Image(systemName: "server.rack")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(MICAPAColor.navy)
                    .frame(width: 36, height: 36)
                    .background(
                        Color(red: 241 / 255, green: 245 / 255, blue: 249 / 255),
                        in: RoundedRectangle(cornerRadius: 10)
                    )

                Text("Servidor")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(MICAPAColor.navy)

                Spacer()

                HStack(spacing: 4) {
                    Image(systemName: isEditingServer ? "lock.open.fill" : "lock.fill")
                        .font(.caption2.weight(.bold))
                    Text(isEditingServer ? "Editando" : "Bloqueado")
                        .font(.caption2.weight(.bold))
                }
                .foregroundStyle(
                    isEditingServer
                        ? Color(red: 180 / 255, green: 83 / 255, blue: 9 / 255)
                        : MICAPAColor.mutedText
                )
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .background(
                    isEditingServer
                        ? Color(red: 254 / 255, green: 243 / 255, blue: 199 / 255)
                        : Color(red: 241 / 255, green: 245 / 255, blue: 249 / 255),
                    in: Capsule()
                )
            }

            if isEditingServer {
                lightTextField(
                    "http://10.0.1.16:3000",
                    text: $serverURL,
                    icon: "globe",
                    keyboard: .URL,
                    autocapitalize: false
                )

                HStack(spacing: 8) {
                    Button {
                        Task {
                            testingServer = true
                            APIClient.shared.baseURLString = serverURL
                            serverURL = APIClient.shared.baseURLString
                            let ok = await APIClient.shared.checkHealth()
                            serverReachable = ok
                            serverStatus = ok
                                ? "Conectado a \(APIClient.shared.baseURLString)"
                                : "Sin respuesta en \(APIClient.shared.baseURLString) (la radio en vivo sigue funcionando)."
                            if ok {
                                await audio.refreshStationAndMetadata()
                                await notifications.registerCurrentDevice()
                                await notifications.syncNotifications(showLocalBannersForNew: false)
                            }
                            testingServer = false
                            isEditingServer = false
                        }
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "checkmark.circle.fill")
                                .font(.caption.weight(.bold))
                            Text(testingServer ? "Probando..." : "Guardar y probar")
                                .font(.caption.weight(.bold))
                        }
                        .foregroundStyle(MICAPAColor.white)
                        .padding(.horizontal, 14)
                        .frame(minHeight: 40)
                        .background(MICAPAColor.navy, in: RoundedRectangle(cornerRadius: 10))
                    }
                    .disabled(testingServer)

                    Button {
                        serverURL = APIClient.shared.baseURLString
                        isEditingServer = false
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "xmark")
                                .font(.caption.weight(.bold))
                            Text("Cancelar")
                                .font(.caption.weight(.bold))
                        }
                        .foregroundStyle(MICAPAColor.navy)
                        .padding(.horizontal, 12)
                        .frame(minHeight: 40)
                        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 10))
                        .overlay(
                            RoundedRectangle(cornerRadius: 10)
                                .stroke(MICAPAColor.border, lineWidth: 1)
                        )
                    }
                }
            } else {
                HStack(spacing: 8) {
                    Image(systemName: "lock.fill")
                        .font(.caption)
                        .foregroundStyle(MICAPAColor.mutedText)
                    Text(serverURL)
                        .font(.subheadline)
                        .foregroundStyle(Color(red: 51 / 255, green: 65 / 255, blue: 85 / 255))
                        .lineLimit(1)
                        .truncationMode(.middle)
                    Spacer()
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 11)
                .background(
                    Color(red: 241 / 255, green: 245 / 255, blue: 249 / 255),
                    in: RoundedRectangle(cornerRadius: 10)
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 10)
                        .stroke(MICAPAColor.border, lineWidth: 1)
                )

                HStack(spacing: 8) {
                    Button {
                        serverStatus = nil
                        isEditingServer = true
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "pencil")
                                .font(.caption.weight(.bold))
                            Text("Cambiar URL")
                                .font(.caption.weight(.bold))
                        }
                        .foregroundStyle(MICAPAColor.navy)
                        .padding(.horizontal, 14)
                        .frame(minHeight: 40)
                        .background(
                            Color(red: 241 / 255, green: 245 / 255, blue: 249 / 255),
                            in: RoundedRectangle(cornerRadius: 10)
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 10)
                                .stroke(MICAPAColor.border, lineWidth: 1)
                        )
                    }

                    Button {
                        Task {
                            testingServer = true
                            let ok = await APIClient.shared.checkHealth()
                            serverReachable = ok
                            serverStatus = ok
                                ? "Conectado a \(APIClient.shared.baseURLString)"
                                : "Sin respuesta en \(APIClient.shared.baseURLString) (la radio en vivo sigue funcionando)."
                            if ok {
                                await audio.refreshStationAndMetadata()
                                await notifications.registerCurrentDevice()
                                await notifications.syncNotifications(showLocalBannersForNew: false)
                            }
                            testingServer = false
                        }
                    } label: {
                        HStack(spacing: 5) {
                            Image(systemName: "wifi")
                                .font(.caption.weight(.bold))
                            Text(testingServer ? "Probando..." : "Probar")
                                .font(.caption.weight(.bold))
                        }
                        .foregroundStyle(MICAPAColor.white)
                        .padding(.horizontal, 14)
                        .frame(minHeight: 40)
                        .background(MICAPAColor.navy, in: RoundedRectangle(cornerRadius: 10))
                    }
                    .disabled(testingServer)
                }
            }

            if let serverStatus {
                HStack(alignment: .top, spacing: 6) {
                    Image(systemName: serverReachable == true ? "checkmark.circle.fill" : "exclamationmark.circle.fill")
                        .font(.caption)
                        .foregroundStyle(serverReachable == true ? Color.green : MICAPAColor.amber)
                    Text(serverStatus)
                        .font(.caption)
                        .foregroundStyle(MICAPAColor.mutedText)
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))
    }

    private var quickPushCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                Image(systemName: "paperplane.fill")
                    .font(.system(size: 15, weight: .bold))
                    .foregroundStyle(
                        Color(red: 180 / 255, green: 83 / 255, blue: 9 / 255)
                    )
                    .frame(width: 34, height: 34)
                    .background(
                        Color(red: 254 / 255, green: 243 / 255, blue: 199 / 255),
                        in: RoundedRectangle(cornerRadius: 10)
                    )

                VStack(alignment: .leading, spacing: 1) {
                    Text("Enviar notificación rápida")
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(MICAPAColor.navy)
                    Text("Envía un aviso inmediato a todos los dispositivos registrados.")
                        .font(.caption)
                        .foregroundStyle(MICAPAColor.mutedText)
                }
            }

            lightTextField("Título del aviso", text: $pushTitle, icon: "textformat")
            lightTextField("Mensaje para la audiencia", text: $pushBody, icon: "text.bubble")

            HStack(spacing: 6) {
                ForEach(["PUSH", "EVENT", "WEEKLY_ACTIVITY", "NOTICE"], id: \.self) { cat in
                    let style = CategoryStyle.forKey(cat)
                    let active = pushCategory == cat
                    Button {
                        pushCategory = cat
                    } label: {
                        HStack(spacing: 4) {
                            Image(systemName: style.icon)
                                .font(.system(size: 10, weight: .bold))
                            Text(style.shortLabel)
                                .font(.caption2.weight(.bold))
                        }
                        .foregroundStyle(active ? MICAPAColor.white : style.text)
                        .frame(maxWidth: .infinity, minHeight: 34)
                        .background(
                            active ? style.accent : style.softBg,
                            in: RoundedRectangle(cornerRadius: 8)
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 8)
                                .stroke(active ? style.accent : style.border, lineWidth: 1)
                        )
                    }
                    .buttonStyle(.plain)
                }
            }

            Button {
                Task { await sendQuickPush() }
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "bell.badge.fill")
                        .font(.subheadline.weight(.bold))
                    Text(sendingPush ? "Enviando..." : "Enviar notificación")
                        .font(.subheadline.weight(.bold))
                }
                .foregroundStyle(MICAPAColor.navy)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(MICAPAColor.amber, in: RoundedRectangle(cornerRadius: 10))
            }
            .disabled(sendingPush)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))
    }

    private func modeToggleButton(
        title: String,
        icon: String,
        active: Bool,
        action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            HStack(spacing: 6) {
                Image(systemName: icon)
                    .font(.caption.weight(.bold))
                Text(title)
                    .font(.subheadline.weight(.bold))
            }
            .foregroundStyle(active ? MICAPAColor.white : MICAPAColor.navy)
            .frame(maxWidth: .infinity, minHeight: 40)
            .background(
                active
                    ? MICAPAColor.navy
                    : Color(red: 241 / 255, green: 245 / 255, blue: 249 / 255),
                in: RoundedRectangle(cornerRadius: 10)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 10)
                    .stroke(active ? MICAPAColor.navy : MICAPAColor.border, lineWidth: 1)
            )
        }
        .buttonStyle(.plain)
    }

    private func lightTextField(
        _ placeholder: String,
        text: Binding<String>,
        icon: String? = nil,
        keyboard: UIKeyboardType = .default,
        autocapitalize: Bool = true
    ) -> some View {
        HStack(spacing: 8) {
            if let icon {
                Image(systemName: icon)
                    .font(.subheadline)
                    .foregroundStyle(MICAPAColor.mutedText)
            }
            TextField(
                "",
                text: text,
                prompt: Text(placeholder).foregroundColor(MICAPAColor.mutedText)
            )
            .foregroundStyle(MICAPAColor.navy)
            .keyboardType(keyboard)
            .textInputAutocapitalization(autocapitalize ? .sentences : .never)
            .autocorrectionDisabled(!autocapitalize)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 11)
        .background(
            Color(red: 248 / 255, green: 250 / 255, blue: 252 / 255),
            in: RoundedRectangle(cornerRadius: 10)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 10)
                .stroke(Color(red: 203 / 255, green: 213 / 255, blue: 225 / 255), lineWidth: 1)
        )
    }

    private func lightSecureField(
        _ placeholder: String,
        text: Binding<String>,
        icon: String? = nil
    ) -> some View {
        HStack(spacing: 8) {
            if let icon {
                Image(systemName: icon)
                    .font(.subheadline)
                    .foregroundStyle(MICAPAColor.mutedText)
            }
            SecureField(
                "",
                text: text,
                prompt: Text(placeholder).foregroundColor(MICAPAColor.mutedText)
            )
            .foregroundStyle(MICAPAColor.navy)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 11)
        .background(
            Color(red: 248 / 255, green: 250 / 255, blue: 252 / 255),
            in: RoundedRectangle(cornerRadius: 10)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 10)
                .stroke(Color(red: 203 / 255, green: 213 / 255, blue: 225 / 255), lineWidth: 1)
        )
    }

    private func sendQuickPush() async {
        errorMessage = nil
        feedback = nil
        let title = pushTitle.trimmingCharacters(in: .whitespacesAndNewlines)
        let body = pushBody.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !title.isEmpty, !body.isEmpty else {
            errorMessage = "Escribe un título y un mensaje para la notificación."
            return
        }
        sendingPush = true
        defer { sendingPush = false }

        do {
            let result = try await APIClient.shared.sendAdminPush(
                title: title,
                body: body,
                category: pushCategory,
                targetScreen: pushCategory == "PUSH" ? "radio" : "feed"
            )
            pushTitle = ""
            pushBody = ""
            pushCategory = "PUSH"
            feedback = "Notificación enviada (\(result.sentCount) dispositivos)."
            await notifications.syncNotifications(showLocalBannersForNew: true)
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func submitAuth() async {
        errorMessage = nil
        feedback = nil
        submitting = true
        defer { submitting = false }

        do {
            if isRegister {
                try await auth.signUp(
                    name: name.trimmingCharacters(in: .whitespaces),
                    email: email.trimmingCharacters(in: .whitespaces),
                    password: password,
                    phone: phone.trimmingCharacters(in: .whitespaces).isEmpty ? nil : phone
                )
            } else {
                try await auth.signIn(
                    email: email.trimmingCharacters(in: .whitespaces),
                    password: password
                )
            }
            password = ""
            feedback = "Sesión iniciada correctamente."
            await notifications.registerCurrentDevice()
            await notifications.syncNotifications(showLocalBannersForNew: false)
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func performDeleteAccount() async {
        errorMessage = nil
        feedback = nil
        submitting = true
        defer { submitting = false }

        do {
            try await auth.deleteAccount()
            feedback = "Tu cuenta fue eliminada permanentemente."
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
