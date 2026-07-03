"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { QRCodeCanvas } from "qrcode.react";
import {
  activateAdminUser,
  AdminMonitoringStats,
  AdminMonitoringUser,
  createAdminCompany,
  createAdminUser,
  createConversation,
  deleteAdminDocument,
  activateAdminCompany,
  disableAdminCompany,
  updateAdminCompany,
  updateAdminAiSettings,
  updateAdminUser,
  enableAdminUserTwoFactor,
  uploadAdminDocument,
  deleteAdminUser,
  disableAdminUserTwoFactor,
  getMe,
  getAdminMonitoringStats,
  listAdminMonitoringUsers,
  listAdminAiSettings,
  listAdminCompanies,
  listAdminDocuments,
  listAdminDeletedDocuments,
  listAdminConversationMessages,
  listAdminUsers,
  listConversations,
  listMessages,
  login,
  removeConversation,
  renameConversation,
  renameAdminConversation,
  resetAdminUserPassword,
  restoreAdminDocument,
  sendChatMessage,
  AdminAiSettings,
  AdminDocument,
  AdminCompany,
  AdminUser,
  Conversation,
  Message,
  User,
} from "@/lib/api";

export default function Home() {
  const [email, setEmail] = useState("admin@local.com");
  const [password, setPassword] = useState("Admin123456");
  const [otp, setOtp] = useState("");
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [conversationId, setConversationId] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [error, setError] = useState("");
  const [showConversations, setShowConversations] = useState(true);
  const [openConversationMenuId, setOpenConversationMenuId] = useState<string | null>(null);
  const [openAdminConversationMenuId, setOpenAdminConversationMenuId] = useState<string | null>(null);
  const [hiddenAdminConversationIds, setHiddenAdminConversationIds] = useState<string[]>([]);
  const [adminConversationTitleOverrides, setAdminConversationTitleOverrides] = useState<Record<string, string>>({});
  const [adminRenameConversationData, setAdminRenameConversationData] = useState<{ id: string; title: string } | null>(null);
  const [adminRenameConversationTitle, setAdminRenameConversationTitle] = useState("");
  const [adminDeleteConversationData, setAdminDeleteConversationData] = useState<{ id: string; title: string } | null>(null);
  const [renameConversationData, setRenameConversationData] = useState<{ id: string; title: string } | null>(null);
  const [renameConversationTitle, setRenameConversationTitle] = useState("");
  const [deleteConversationData, setDeleteConversationData] = useState<{ id: string; title: string } | null>(null);
  const [activeView, setActiveView] = useState<"chat" | "monitor" | "admin">("chat");
  const [adminCompanies, setAdminCompanies] = useState<AdminCompany[]>([]);
  const [editCompanyData, setEditCompanyData] = useState<AdminCompany | null>(null);
  const [editCompanyForm, setEditCompanyForm] = useState({
    name: "",
    business_name: "",
    commercial_name: "",
    slug: "",
  });
  const [adminConfirmAction, setAdminConfirmAction] = useState<{
    type: "disableCompany" | "activateCompany" | "disableUser" | "activateUser" | "deleteDocument" | "disableTwoFactor";
    id: string;
    name: string;
  } | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminAiSettings, setAdminAiSettings] = useState<AdminAiSettings[]>([]);
  const [adminDocumentsCompanySlug, setAdminDocumentsCompanySlug] = useState("");
  const [adminDocuments, setAdminDocuments] = useState<AdminDocument[]>([]);
  const [adminDeletedDocuments, setAdminDeletedDocuments] = useState<AdminDocument[]>([]);
  const [editAiSettingsData, setEditAiSettingsData] = useState<AdminAiSettings | null>(null);
  const [editAiSettingsForm, setEditAiSettingsForm] = useState({
    default_model: "opencode/big-pickle",
    assistant_name: "",
    assistant_role: "",
    assistant_tone: "",
    assistant_rules: "",
  });
  const [editUserData, setEditUserData] = useState<AdminUser | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    name: "",
    email: "",
    companySlug: "",
    role: "USER",
  });
  const [twoFactorSetupData, setTwoFactorSetupData] = useState<{
    userId: string;
    email: string;
    secret: string;
    otpauth_url: string;
    message: string;
  } | null>(null);
  const [resetPasswordData, setResetPasswordData] = useState<AdminUser | null>(null);
  const [resetPasswordForm, setResetPasswordForm] = useState({
    password: "",
    confirmPassword: "",
  });
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [monitoringStats, setMonitoringStats] = useState<AdminMonitoringStats | null>(null);
  const [monitoringCompanySlug, setMonitoringCompanySlug] = useState("all");
  const [monitoringPeriod, setMonitoringPeriod] = useState<"today" | "7d" | "30d" | "all">("all");
  const [monitoringLoading, setMonitoringLoading] = useState(false);
  const [monitoringUsers, setMonitoringUsers] = useState<AdminMonitoringUser[]>([]);
  const [monitoringUserSearch, setMonitoringUserSearch] = useState("");
  const [expandedMonitoringUserIds, setExpandedMonitoringUserIds] = useState<string[]>([]);
  const [adminSidebarCompanySlug, setAdminSidebarCompanySlug] = useState("");
  const [adminUserSearch, setAdminUserSearch] = useState("");
  const [expandedAdminUserIds, setExpandedAdminUserIds] = useState<string[]>([]);
  const [appLang, setAppLang] = useState<"es" | "en">("es");
  const [appTheme, setAppTheme] = useState<"light" | "dark">("light");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem("lumora_theme");
    const savedLang = localStorage.getItem("lumora_lang");
    const savedSidebar = localStorage.getItem("lumora_sidebar_collapsed");
    const savedHiddenAdminConversations = localStorage.getItem("lumora_hidden_admin_conversations");
    const savedAdminConversationTitles = localStorage.getItem("lumora_admin_conversation_titles");

    if (savedHiddenAdminConversations) {
      try {
        const parsedHidden = JSON.parse(savedHiddenAdminConversations);
        if (Array.isArray(parsedHidden)) {
          setHiddenAdminConversationIds(parsedHidden.filter((value) => typeof value === "string"));
        }
      } catch {
        localStorage.removeItem("lumora_hidden_admin_conversations");
      }
    }

    if (savedAdminConversationTitles) {
      try {
        const parsedTitles = JSON.parse(savedAdminConversationTitles);
        if (parsedTitles && typeof parsedTitles === "object" && !Array.isArray(parsedTitles)) {
          setAdminConversationTitleOverrides(parsedTitles as Record<string, string>);
        }
      } catch {
        localStorage.removeItem("lumora_admin_conversation_titles");
      }
    }

    if (savedTheme === "dark" || savedTheme === "light") {
      setAppTheme(savedTheme);
    }

    if (savedLang === "es" || savedLang === "en") {
      setAppLang(savedLang);
    }

    if (savedSidebar === "true" || savedSidebar === "false") {
      setSidebarCollapsed(savedSidebar === "true");
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-lumora-theme", appTheme);
    document.documentElement.classList.toggle("lumora-dark", appTheme === "dark");
    localStorage.setItem("lumora_theme", appTheme);
  }, [appTheme]);

  useEffect(() => {
    localStorage.setItem("lumora_lang", appLang);
  }, [appLang]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loadingChat, conversationId]);

  const currentConversation = conversations.find(
    (conversation) => conversation.id === conversationId,
  );

  const hasAdminAccess = Boolean(user?.permissions?.includes("admin.access"));
  const hasChatAccess = Boolean(user?.permissions?.includes("chat.use"));
  const canRenameOwnChat = Boolean(user?.permissions?.includes("chat.rename_own"));
  const canDeleteOwnChat = Boolean(user?.permissions?.includes("chat.delete_own"));
  const hasMonitoringAccess = Boolean(user?.permissions?.includes("monitoring.view"));
  const canViewAllMonitoring = Boolean(
    user?.role === "SUPER_ADMIN" || user?.permissions?.includes("monitoring.view_all"),
  );
  const canExportMonitoring = Boolean(user?.permissions?.includes("monitoring.export"));

  useEffect(() => {
    if (!user) {
      return;
    }

    const goToFirstAllowedView = () => {
      if (hasChatAccess) {
        setActiveView("chat");
        return;
      }

      if (hasMonitoringAccess) {
        setActiveView("monitor");
        return;
      }

      if (hasAdminAccess) {
        setActiveView("admin");
      }
    };

    if (activeView === "chat" && !hasChatAccess) {
      goToFirstAllowedView();
      return;
    }

    if (activeView === "monitor" && !hasMonitoringAccess) {
      goToFirstAllowedView();
      return;
    }

    if (activeView === "admin" && !hasAdminAccess) {
      goToFirstAllowedView();
    }
  }, [activeView, hasChatAccess, hasMonitoringAccess, hasAdminAccess, user]);

  useEffect(() => {
    if (!canViewAllMonitoring && monitoringCompanySlug === "all" && user?.company_slug) {
      setMonitoringCompanySlug(user.company_slug);
    }
  }, [canViewAllMonitoring, monitoringCompanySlug, user?.company_slug]);

  const ui = appLang === "es"
    ? {
        company: "Empresa",
        searchUser: "Buscar usuario...",
        users: "Usuarios",
        noUsers: "No hay usuarios para esta empresa.",
        newChat: "Nuevo chat",
        conversations: "Conversaciones",
        noConversations: "Sin conversaciones todavía.",
        rename: "Renombrar",
        delete: "Borrar",
        activeConversation: "Conversación activa",
        activeNow: "Activo ahora",
        active: "Activa",
        used: "Usada",
        writeMessage: "Escribe un mensaje...",
        send: "Enviar",
        firstMessage: "Escribe tu primer mensaje para hablar con Lumora.",
        assistantTyping: "está respondiendo...",
        monitor: "Monitoreo",
        monitorSub: "Resumen de empresas, usuarios, actividad y preguntas frecuentes.",
        companies: "Empresas",
        usersTotal: "Usuarios",
        activeUsers: "Usuarios activos",
        inactiveUsers: "Usuarios desactivados",
        conversationsTotal: "Conversaciones",
        registered: "registradas",
        usageByCompany: "Uso por empresa",
        usageByCompanySub: "Conversaciones registradas por empresa.",
        userStatus: "Estado de usuarios",
        enabled: "activos",
        disabled: "desactivados",
        recentQuestions: "Preguntas / chats más recientes",
        recentQuestionsSub: "Vista rápida de lo que más están preguntando los usuarios.",
        chatQuestion: "Chat / pregunta",
        lastActivity: "Última actividad",
        adminPanel: "Panel Admin",
        adminPanelSub: "Empresas, usuarios, documentos, IA y permisos.",
        createCompanyBrand: "Crear empresa / marca",
        createCompany: "Crear empresa",
        companiesBrands: "Empresas / marcas",
        name: "Nombre",
        slug: "Slug",
        folder: "Carpeta",
        status: "Estado",
        actions: "Acciones",
        edit: "Editar",
        deactivate: "Desactivar",
        reactivate: "Reactivar",
        aiSettingsByCompany: "Configuración IA por empresa",
        aiSettingsSub: "Configura modelo, nombre, rol, tono y reglas del asistente por empresa.",
        model: "Modelo",
        assistant: "Asistente",
        editAi: "Editar IA",
        companyDocuments: "Documentos por empresa",
        companyDocumentsSub: "Sube PDF, TXT, MD, DOCX, XLSX o PPTX. Se guardan automáticamente en docs/empresa/tipo.",
        refresh: "Actualizar",
        selectCompany: "Selecciona empresa",
        uploadDocument: "Subir documento",
        deletedDocuments: "Documentos eliminados",
        deletedDocumentsSub: "Archivos movidos a tempos por empresa. Puedes restaurarlos si se eliminaron por error.",
        refreshDeleted: "Actualizar eliminados",
        document: "Documento",
        route: "Ruta",
        type: "Tipo",
        size: "Tamaño",
        updated: "Actualizado",
        restore: "Restaurar",
        createUser: "Crear usuario",
        usersList: "Usuarios",
        email: "Correo",
        role: "Rol",
        twoFactor: "2FA",
        resetPassword: "Restablecer contraseña",
        enableTwoFactor: "Activar 2FA",
        disableTwoFactor: "Desactivar 2FA",
        activeStatus: "Activa",
        inactiveStatus: "Inactiva",
        activeUserStatus: "Activo",
        inactiveUserStatus: "Inactivo",
        logout: "Cerrar sesión",
      }
    : {
        company: "Company",
        searchUser: "Search user...",
        users: "Users",
        noUsers: "No users found for this company.",
        newChat: "New chat",
        conversations: "Conversations",
        noConversations: "No conversations yet.",
        rename: "Rename",
        delete: "Delete",
        activeConversation: "Active conversation",
        activeNow: "Active now",
        active: "Active",
        used: "Used",
        writeMessage: "Write a message...",
        send: "Send",
        firstMessage: "Write your first message to talk with Lumora.",
        assistantTyping: "is replying...",
        monitor: "Monitoring",
        monitorSub: "Overview of companies, users, activity and frequent questions.",
        companies: "Companies",
        usersTotal: "Users",
        activeUsers: "Active users",
        inactiveUsers: "Disabled users",
        conversationsTotal: "Conversations",
        registered: "registered",
        usageByCompany: "Usage by company",
        usageByCompanySub: "Registered conversations by company.",
        userStatus: "User status",
        enabled: "active",
        disabled: "disabled",
        recentQuestions: "Recent questions / chats",
        recentQuestionsSub: "Quick view of what users are asking the most.",
        chatQuestion: "Chat / question",
        lastActivity: "Last activity",
        adminPanel: "Admin Panel",
        adminPanelSub: "Companies, users, documents, AI and permissions.",
        createCompanyBrand: "Create company / brand",
        createCompany: "Create company",
        companiesBrands: "Companies / brands",
        name: "Name",
        slug: "Slug",
        folder: "Folder",
        status: "Status",
        actions: "Actions",
        edit: "Edit",
        deactivate: "Deactivate",
        reactivate: "Reactivate",
        aiSettingsByCompany: "AI settings by company",
        aiSettingsSub: "Configure model, name, role, tone and assistant rules by company.",
        model: "Model",
        assistant: "Assistant",
        editAi: "Edit AI",
        companyDocuments: "Company documents",
        companyDocumentsSub: "Upload PDF, TXT, MD, DOCX, XLSX or PPTX. Files are stored automatically in docs/company/type.",
        refresh: "Refresh",
        selectCompany: "Select company",
        uploadDocument: "Upload document",
        deletedDocuments: "Deleted documents",
        deletedDocumentsSub: "Files moved to tempos by company. You can restore them if they were deleted by mistake.",
        refreshDeleted: "Refresh deleted",
        document: "Document",
        route: "Path",
        type: "Type",
        size: "Size",
        updated: "Updated",
        restore: "Restore",
        createUser: "Create user",
        usersList: "Users",
        email: "Email",
        role: "Role",
        twoFactor: "2FA",
        resetPassword: "Reset password",
        enableTwoFactor: "Enable 2FA",
        disableTwoFactor: "Disable 2FA",
        activeStatus: "Active",
        inactiveStatus: "Inactive",
        activeUserStatus: "Active",
        inactiveUserStatus: "Inactive",
        logout: "Log out",
      };

  const selectedAdminSidebarCompanySlug =
    adminSidebarCompanySlug ||
    user?.company_slug ||
    adminCompanies[0]?.slug ||
    "";

  const selectedAdminSidebarCompany = adminCompanies.find(
    (company) => company.slug === selectedAdminSidebarCompanySlug,
  );

  const filteredAdminSidebarUsers = adminUsers.filter((adminUser) => {
    const sameCompany =
      !selectedAdminSidebarCompanySlug ||
      adminUser.company_slug === selectedAdminSidebarCompanySlug;

    const searchValue = adminUserSearch.trim().toLowerCase();

    const matchesSearch =
      !searchValue ||
      adminUser.name.toLowerCase().includes(searchValue) ||
      adminUser.email.toLowerCase().includes(searchValue) ||
      adminUser.role.toLowerCase().includes(searchValue);

    return sameCompany && matchesSearch;
  });

  const monitorTotalCompanies = monitoringStats?.totals.total_companies ?? 0;
  const monitorActiveCompanies = monitoringStats?.totals.active_companies ?? 0;
  const monitorTotalUsers = monitoringStats?.totals.total_users ?? 0;
  const monitorActiveUsers = monitoringStats?.totals.active_users ?? 0;
  const monitorInactiveUsers = monitoringStats?.totals.inactive_users ?? 0;
  const monitorTotalConversations = monitoringStats?.totals.total_conversations ?? 0;
  const monitorTotalMessages = monitoringStats?.totals.total_messages ?? 0;
  const monitorUserMessages = monitoringStats?.totals.user_messages ?? 0;
  const monitorAssistantMessages = monitoringStats?.totals.assistant_messages ?? 0;
  const monitorRealUsageByCompany = monitoringStats?.usage_by_company ?? [];
  const monitorTopUsers = monitoringStats?.top_users ?? [];
  const monitorRecentConversationsReal = monitoringStats?.recent_conversations ?? [];
  const monitorTopQuestionsReal = monitoringStats?.top_questions ?? [];

  const monitorMaxCompanyUsage = Math.max(
    1,
    ...monitorRealUsageByCompany.map(
      (company) => company.message_count || company.conversation_count || 0,
    ),
  );


  function getInitials(name?: string) {
    const cleanName = (name || "Usuario").trim();

    return cleanName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U";
  }

  function formatRoleLabel(role?: string) {
    if (role === "SUPER_ADMIN") {
      return "Admin";
    }

    if (role === "COMPANY_ADMIN") {
      return "Admin empresa";
    }

    return "Usuario";
  }

  function toggleAdminUserChats(userId: string) {
    setExpandedAdminUserIds((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    );
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  function formatRelativeTime(dateValue: string) {
    const date = new Date(dateValue);
    const diffMs = Date.now() - date.getTime();
    const diffSeconds = Math.max(0, Math.floor(diffMs / 1000));
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSeconds < 30) {
      return "ahora";
    }

    if (diffMinutes < 1) {
      return "hace menos de 1 min";
    }

    if (diffMinutes < 60) {
      return `hace ${diffMinutes} min`;
    }

    if (diffHours < 24) {
      return `hace ${diffHours} h`;
    }

    if (diffDays === 1) {
      return "ayer";
    }

    return `hace ${diffDays} días`;
  }

  useEffect(() => {
    const savedToken = localStorage.getItem("opencode_chat_token");

    if (!savedToken) {
      return;
    }

    const tokenToRestore = savedToken;

    async function restoreSession() {
      setLoadingLogin(true);
      setError("");

      try {
        const meData = await getMe(tokenToRestore);

        setToken(tokenToRestore);
        setUser(meData.user);

        const updatedConversations = await refreshConversations(tokenToRestore);
        const firstConversation = updatedConversations[0];

        if (firstConversation) {
          const messagesData = await listMessages(tokenToRestore, firstConversation.id);

          setConversationId(firstConversation.id);
          setMessages(messagesData.messages);
        }
      } catch (err) {
        localStorage.removeItem("opencode_chat_token");
        setToken("");
        setUser(null);
        setConversationId("");
        setConversations([]);
        setMessages([]);
      } finally {
        setLoadingLogin(false);
      }
    }

    void restoreSession();
  }, []);

  useEffect(() => {
    if (token && hasAdminAccess && adminCompanies.length === 0) {
      refreshAdminData(token);
    }
  }, [token, hasAdminAccess, adminCompanies.length]);

  useEffect(() => {
    if (!hasAdminAccess || adminSidebarCompanySlug || adminCompanies.length === 0) {
      return;
    }

    const ownCompany = adminCompanies.find(
      (company) => company.slug === user?.company_slug,
    );

    setAdminSidebarCompanySlug((ownCompany || adminCompanies[0]).slug);
  }, [hasAdminAccess, adminSidebarCompanySlug, adminCompanies, user?.company_slug]);

  useEffect(() => {
    if (
      (activeView === "admin" || activeView === "monitor") &&
      token &&
      adminCompanies.length > 0 &&
      !adminDocumentsCompanySlug
    ) {
      const firstCompany = adminCompanies.find((company) => company.active) || adminCompanies[0];

      if (firstCompany) {
        setAdminDocumentsCompanySlug(firstCompany.slug);
      }
    }
  }, [activeView, token, adminCompanies, adminDocumentsCompanySlug]);

  useEffect(() => {
    if (activeView === "monitor" && token) {
      void refreshMonitoringData();
    }
  }, [activeView, token, monitoringCompanySlug, monitoringPeriod]);

  useEffect(() => {
    if (activeView === "admin" && token && adminDocumentsCompanySlug) {
      refreshAdminDocuments(adminDocumentsCompanySlug, token);
      refreshAdminDeletedDocuments(adminDocumentsCompanySlug, token);
    }
  }, [activeView, token, adminDocumentsCompanySlug]);

  async function refreshConversations(authToken: string) {
    const data = await listConversations(authToken);
    setConversations(data.conversations);
    return data.conversations;
  }

  async function refreshMonitoringData() {
    if (!token) {
      return;
    }

    setMonitoringLoading(true);

    try {
      const [stats, usersData] = await Promise.all([
        getAdminMonitoringStats(token, {
          companySlug: monitoringCompanySlug,
          period: monitoringPeriod,
        }),
        listAdminMonitoringUsers(token, {
          companySlug: monitoringCompanySlug,
        }),
      ]);

      setMonitoringStats(stats);
      setMonitoringUsers(usersData.users);
      setAdminError("");
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "No se pudo cargar el monitoreo");
    } finally {
      setMonitoringLoading(false);
    }
  }

  async function refreshAdminData(authToken = token) {
    if (!authToken) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      const [companiesData, usersData, aiSettingsData] = await Promise.all([
        listAdminCompanies(authToken),
        listAdminUsers(authToken),
        listAdminAiSettings(authToken),
      ]);

      setAdminCompanies(companiesData.companies);
      setAdminUsers(usersData.users);
      setAdminAiSettings(aiSettingsData.settings);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al cargar panel admin",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  async function refreshAdminDocuments(companySlug = adminDocumentsCompanySlug, authToken = token) {
    if (!authToken || !companySlug) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      const data = await listAdminDocuments(authToken, companySlug);
      setAdminDocuments(data.documents);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al cargar documentos",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  async function refreshAdminDeletedDocuments(companySlug = adminDocumentsCompanySlug, authToken = token) {
    if (!authToken || !companySlug) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      const data = await listAdminDeletedDocuments(authToken, companySlug);
      setAdminDeletedDocuments(data.documents);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al cargar documentos eliminados",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  async function handleUploadAdminDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token || !adminDocumentsCompanySlug) {
      return;
    }

    const formData = new FormData(event.currentTarget);
    const file = formData.get("file");

    if (!(file instanceof File) || !file.name) {
      setAdminError("Selecciona un archivo");
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      await uploadAdminDocument(token, adminDocumentsCompanySlug, file);
      event.currentTarget.reset();
      await refreshAdminDocuments(adminDocumentsCompanySlug, token);
      await refreshAdminDeletedDocuments(adminDocumentsCompanySlug, token);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al subir documento",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  async function handleDeleteAdminDocument(relativePath: string) {
    if (!token || !adminDocumentsCompanySlug) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      await deleteAdminDocument(token, adminDocumentsCompanySlug, relativePath);
      await refreshAdminDocuments(adminDocumentsCompanySlug, token);
      await refreshAdminDeletedDocuments(adminDocumentsCompanySlug, token);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al eliminar documento",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  async function handleRestoreAdminDocument(temposRelativePath: string) {
    if (!token || !adminDocumentsCompanySlug) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      await restoreAdminDocument(token, adminDocumentsCompanySlug, temposRelativePath);
      await refreshAdminDocuments(adminDocumentsCompanySlug, token);
      await refreshAdminDeletedDocuments(adminDocumentsCompanySlug, token);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al restaurar documento",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  async function handleOpenAdminPanel() {
    if (!token || !hasAdminAccess) {
      return;
    }

    setActiveView("admin");
    await refreshAdminData(token);
  }

  async function handleCreateAdminCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    setAdminLoading(true);
    setAdminError("");

    try {
      await createAdminCompany(token, {
        name: String(formData.get("name") || ""),
        business_name: String(formData.get("business_name") || ""),
        commercial_name: String(formData.get("commercial_name") || ""),
        slug: String(formData.get("slug") || ""),
      });

      form.reset();
      await refreshAdminData(token);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Error al crear empresa");
    } finally {
      setAdminLoading(false);
    }
  }

  function handleEditAdminCompany(company: AdminCompany) {
    setAdminError("");
    setEditCompanyData(company);
    setEditCompanyForm({
      name: company.name || "",
      business_name: company.business_name || "",
      commercial_name: company.commercial_name || "",
      slug: company.slug || "",
    });
  }

  async function handleUpdateAdminCompany() {
    if (!token || !editCompanyData) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      await updateAdminCompany(token, editCompanyData.id, editCompanyForm);
      setEditCompanyData(null);
      await refreshAdminData(token);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Error al editar empresa");
    } finally {
      setAdminLoading(false);
    }
  }

  function handleDisableAdminCompany(companyId: string, companyName: string) {
    setAdminError("");
    setAdminConfirmAction({
      type: "disableCompany",
      id: companyId,
      name: companyName,
    });
  }

  function handleActivateAdminCompany(companyId: string, companyName: string) {
    setAdminError("");
    setAdminConfirmAction({
      type: "activateCompany",
      id: companyId,
      name: companyName,
    });
  }

  function handleEditAdminAiSettings(settings: AdminAiSettings) {
    setAdminError("");
    setEditAiSettingsData(settings);
    setEditAiSettingsForm({
      default_model: settings.default_model || "opencode/big-pickle",
      assistant_name: settings.assistant_name || "",
      assistant_role: settings.assistant_role || "",
      assistant_tone: settings.assistant_tone || "",
      assistant_rules: settings.assistant_rules || "",
    });
  }

  async function handleUpdateAdminAiSettings() {
    if (!token || !editAiSettingsData) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      await updateAdminAiSettings(
        token,
        editAiSettingsData.company_id,
        editAiSettingsForm,
      );

      setEditAiSettingsData(null);
      await refreshAdminData(token);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al guardar configuración IA",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  function handleEditAdminUser(adminUser: AdminUser) {
    setAdminError("");
    setEditUserData(adminUser);
    setEditUserForm({
      name: adminUser.name || "",
      email: adminUser.email || "",
      companySlug: adminUser.company_slug || "",
      role: adminUser.role || "USER",
    });
  }

  async function handleUpdateAdminUser() {
    if (!token || !editUserData) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      await updateAdminUser(token, editUserData.id, editUserForm);
      setEditUserData(null);
      await refreshAdminData(token);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Error al editar usuario");
    } finally {
      setAdminLoading(false);
    }
  }

  async function handleEnableAdminUserTwoFactor(adminUser: AdminUser) {
    if (!token || user?.role !== "SUPER_ADMIN") {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      const data = await enableAdminUserTwoFactor(token, adminUser.id);
      setTwoFactorSetupData(data);
      await refreshAdminData();
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : "Error al activar 2FA",
      );
    } finally {
      setAdminLoading(false);
    }
  }

  function handleDisableAdminUserTwoFactor(adminUser: AdminUser) {
    if (user?.role !== "SUPER_ADMIN") {
      return;
    }

    setAdminConfirmAction({
      type: "disableTwoFactor",
      id: adminUser.id,
      name: adminUser.email,
    });
  }

  function handleResetPasswordAdminUser(adminUser: AdminUser) {
    setAdminError("");
    setResetPasswordData(adminUser);
    setResetPasswordForm({
      password: "",
      confirmPassword: "",
    });
  }

  async function handleConfirmResetPasswordAdminUser() {
    if (!token || !resetPasswordData) {
      return;
    }

    const password = resetPasswordForm.password.trim();
    const confirmPassword = resetPasswordForm.confirmPassword.trim();

    if (password.length < 8) {
      setAdminError("La contraseña debe tener al menos 8 caracteres");
      return;
    }

    if (password !== confirmPassword) {
      setAdminError("Las contraseñas no coinciden");
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      await resetAdminUserPassword(token, resetPasswordData.id, password);
      setResetPasswordData(null);
      setResetPasswordForm({
        password: "",
        confirmPassword: "",
      });
      await refreshAdminData(token);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Error al restablecer contraseña");
    } finally {
      setAdminLoading(false);
    }
  }

  function handleDeleteAdminUser(userId: string, userName: string) {
    setAdminError("");
    setAdminConfirmAction({
      type: "disableUser",
      id: userId,
      name: userName,
    });
  }

  function handleActivateAdminUser(userId: string, userName: string) {
    setAdminError("");
    setAdminConfirmAction({
      type: "activateUser",
      id: userId,
      name: userName,
    });
  }

  async function handleConfirmAdminAction() {
    if (!token || !adminConfirmAction) {
      return;
    }

    setAdminLoading(true);
    setAdminError("");

    try {
      if (adminConfirmAction.type === "disableCompany") {
        await disableAdminCompany(token, adminConfirmAction.id);
      }

      if (adminConfirmAction.type === "activateCompany") {
        await activateAdminCompany(token, adminConfirmAction.id);
      }

      if (adminConfirmAction.type === "disableUser") {
        await deleteAdminUser(token, adminConfirmAction.id);
      }

      if (adminConfirmAction.type === "activateUser") {
        await activateAdminUser(token, adminConfirmAction.id);
      }

      setAdminConfirmAction(null);
      await refreshAdminData(token);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Error al ejecutar accion");
    } finally {
      setAdminLoading(false);
    }
  }

  async function handleCreateAdminUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    setAdminLoading(true);
    setAdminError("");

    try {
      await createAdminUser(token, {
        name: String(formData.get("name") || ""),
        email: String(formData.get("email") || ""),
        password: String(formData.get("password") || ""),
        companySlug: String(formData.get("companySlug") || ""),
        role: String(formData.get("role") || "USER"),
      });

      form.reset();
      await refreshAdminData(token);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "Error al crear usuario");
    } finally {
      setAdminLoading(false);
    }
  }

  function handleRenameConversation(id: string, currentTitle: string) {
    setOpenConversationMenuId(null);
    setRenameConversationData({ id, title: currentTitle });
    setRenameConversationTitle(currentTitle);
  }

  async function handleConfirmRenameConversation() {
    if (!token || !renameConversationData) {
      return;
    }

    const newTitle = renameConversationTitle.trim();

    if (!newTitle) {
      return;
    }

    setLoadingChat(true);
    setError("");

    try {
      await renameConversation(token, renameConversationData.id, newTitle);
      await refreshConversations(token);

      if (conversationId === renameConversationData.id) {
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === renameConversationData.id
              ? { ...conversation, title: newTitle }
              : conversation,
          ),
        );
      }

      setRenameConversationData(null);
      setRenameConversationTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al renombrar chat");
    } finally {
      setLoadingChat(false);
    }
  }

  function handleDeleteConversation(id: string, title = "este chat") {
    setOpenConversationMenuId(null);
    setDeleteConversationData({ id, title });
  }

  async function handleConfirmDeleteConversation() {
    if (!token || !deleteConversationData) {
      return;
    }

    setLoadingChat(true);
    setError("");

    try {
      await removeConversation(token, deleteConversationData.id);
      const updatedConversations = await refreshConversations(token);

      if (conversationId === deleteConversationData.id) {
        const nextConversation = updatedConversations[0];

        if (nextConversation) {
          const messagesData = await listMessages(token, nextConversation.id);
          setConversationId(nextConversation.id);
          setMessages(messagesData.messages);
        } else {
          setConversationId("");
          setMessages([]);
        }
      }

      setDeleteConversationData(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al borrar chat");
    } finally {
      setLoadingChat(false);
    }
  }


  function getAdminConversationTitle(conversation: { id: string; title: string | null }) {
    return adminConversationTitleOverrides[conversation.id] || conversation.title || ui.newChat;
  }

  function handleRenameAdminSidebarConversation(conversation: { id: string; title: string | null }) {
    const currentTitle = getAdminConversationTitle(conversation);
    const nextTitle = window.prompt(
      appLang === "es" ? "Nuevo nombre del chat" : "New chat name",
      currentTitle,
    );

    const cleanTitle = nextTitle?.trim();

    if (!cleanTitle || cleanTitle === currentTitle) {
      setOpenAdminConversationMenuId(null);
      return;
    }

    setAdminConversationTitleOverrides((current) => {
      const updated = { ...current, [conversation.id]: cleanTitle };
      localStorage.setItem("lumora_admin_conversation_titles", JSON.stringify(updated));
      return updated;
    });

    // Solo actualiza la vista local del admin. No toca BD.
    setAdminUsers((currentUsers) =>
      currentUsers.map((adminUser) => ({
        ...adminUser,
        recent_conversations: (adminUser.recent_conversations || []).map((item) =>
          item.id === conversation.id
            ? { ...item, title: cleanTitle }
            : item,
        ),
      })),
    );

    setConversations((currentConversations) =>
      currentConversations.map((item) =>
        item.id === conversation.id
          ? { ...item, title: cleanTitle }
          : item,
      ),
    );

    setOpenAdminConversationMenuId(null);
  }

  function handleHideAdminSidebarConversation(conversation: { id: string }) {
    const confirmed = window.confirm(
      appLang === "es"
        ? "Este chat se quitará de tu vista. ¿Continuar?"
        : "This chat will be removed from your view. Continue?",
    );

    if (!confirmed) {
      setOpenAdminConversationMenuId(null);
      return;
    }

    setHiddenAdminConversationIds((current) => {
      const updated = current.includes(conversation.id)
        ? current
        : [...current, conversation.id];

      localStorage.setItem("lumora_hidden_admin_conversations", JSON.stringify(updated));
      return updated;
    });

    // Solo quita el chat de la vista local del admin. No toca BD.
    setAdminUsers((currentUsers) =>
      currentUsers.map((adminUser) => ({
        ...adminUser,
        recent_conversations: (adminUser.recent_conversations || []).filter(
          (item) => item.id !== conversation.id,
        ),
      })),
    );

    if (conversationId === conversation.id) {
      setConversationId("");
      setMessages([]);
    }

    setOpenAdminConversationMenuId(null);
  }

  async function confirmRenameAdminConversationFromModal() {
    if (!token || !adminRenameConversationData) {
      return;
    }

    const cleanTitle = adminRenameConversationTitle.trim();

    if (!cleanTitle) {
      return;
    }

    const conversationIdToRename = adminRenameConversationData.id;

    try {
      const updatedConversation = await renameAdminConversation(
        token,
        conversationIdToRename,
        cleanTitle,
      );

      const savedTitle = updatedConversation.title || cleanTitle;

      setAdminConversationTitleOverrides((current) => {
        const updated = {
          ...current,
          [conversationIdToRename]: savedTitle,
        };

        localStorage.setItem("lumora_admin_conversation_titles", JSON.stringify(updated));
        return updated;
      });

      setAdminUsers((currentUsers) =>
        currentUsers.map((adminUser) => ({
          ...adminUser,
          recent_conversations: (adminUser.recent_conversations || []).map((item) =>
            item.id === conversationIdToRename
              ? { ...item, title: savedTitle }
              : item,
          ),
        })),
      );

      setConversations((currentConversations) =>
        currentConversations.map((item) =>
          item.id === conversationIdToRename
            ? { ...item, title: savedTitle }
            : item,
        ),
      );

      if (conversationId === conversationIdToRename) {
        setConversations((currentConversations) =>
          currentConversations.map((item) =>
            item.id === conversationIdToRename
              ? { ...item, title: savedTitle }
              : item,
          ),
        );
      }

      await refreshAdminData();

      setAdminRenameConversationData(null);
      setAdminRenameConversationTitle("");
      setAdminError("");
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : "No se pudo renombrar el chat");
    }
  }

  function confirmDeleteAdminConversationFromModal() {
    if (!adminDeleteConversationData) {
      return;
    }

    const conversationIdToHide = adminDeleteConversationData.id;

    setHiddenAdminConversationIds((current) => {
      const updated = current.includes(conversationIdToHide)
        ? current
        : [...current, conversationIdToHide];

      localStorage.setItem("lumora_hidden_admin_conversations", JSON.stringify(updated));
      return updated;
    });

    setAdminUsers((currentUsers) =>
      currentUsers.map((adminUser) => ({
        ...adminUser,
        recent_conversations: (adminUser.recent_conversations || []).filter(
          (item) => item.id !== conversationIdToHide,
        ),
      })),
    );

    if (conversationId === conversationIdToHide) {
      setConversationId("");
      setMessages([]);
    }

    setAdminDeleteConversationData(null);
  }

  async function handleOpenAdminRecentConversation(conversation: {
    id: string;
    title: string | null;
    updated_at: string;
  }) {
    if (!token) {
      return;
    }

    setActiveView("monitor");
    setError("");
    setMessages([]);
    setLoadingChat(true);

    try {
      const data = await listAdminConversationMessages(token, conversation.id);

      setConversationId(data.conversation.id);
      setMessages(data.messages);

      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
      }, 150);

      setConversations((current) => {
        const exists = current.some((item) => item.id === data.conversation.id);

        if (exists) {
          return current.map((item) =>
            item.id === data.conversation.id
              ? {
                  ...item,
                  title: data.conversation.title,
                  updated_at: data.conversation.updated_at,
                }
              : item,
          );
        }

        return [
          {
            id: data.conversation.id,
            user_id: data.conversation.user_id || "",
            company_id: data.conversation.company_id || "",
            title: data.conversation.title,
            model: data.conversation.model,
            created_at: data.conversation.created_at,
            updated_at: data.conversation.updated_at,
          },
          ...current,
        ];
      });
    } catch (err) {
      setConversationId("");
      setMessages([]);
      setError(err instanceof Error ? err.message : "No se pudo abrir el chat de este usuario.");
    } finally {
      setLoadingChat(false);
    }
  }

  async function handleOpenConversation(id: string) {
    if (!token) {
      return;
    }

    setLoadingChat(true);
    setError("");

    try {
      const data = await listMessages(token, id);

      setConversationId(id);
      setMessages(data.messages);
      setActiveView("chat");
      setOpenConversationMenuId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al abrir chat");
    } finally {
      setLoadingChat(false);
    }
  }

  async function handleNewConversation() {
    if (!token) {
      return;
    }

    setLoadingChat(true);
    setError("");

    try {
      const data = await createConversation(token);

      setConversationId(data.id);
      setMessages([]);

      await refreshConversations(token);
      setActiveView("chat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear chat");
    } finally {
      setLoadingChat(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoadingLogin(true);
    setError("");

    try {
      const loginData = await login(
        email,
        password,
        requiresTwoFactor ? otp.trim() : undefined,
      );

      if (loginData.requires_2fa) {
        setRequiresTwoFactor(true);
        setOtp("");
        setError("Ingresa el código OTP de tu app Authenticator");
        return;
      }

      if (!loginData.access_token || !loginData.user) {
        throw new Error("Respuesta de login inválida");
      }

      localStorage.setItem("opencode_chat_token", loginData.access_token);

      const existingConversations = await refreshConversations(loginData.access_token);

      let selectedConversation = existingConversations[0];

      if (!selectedConversation) {
        selectedConversation = await createConversation(loginData.access_token);
        await refreshConversations(loginData.access_token);
      }

      const messagesData = await listMessages(
        loginData.access_token,
        selectedConversation.id,
      );

      setToken(loginData.access_token);
      setUser(loginData.user);
      setConversationId(selectedConversation.id);
      setMessages(messagesData.messages);
      setRequiresTwoFactor(false);
      setOtp("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoadingLogin(false);
    }
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();

    if (!message || !token || !conversationId) {
      return;
    }

    setLoadingChat(true);
    setError("");
    setInput("");

    try {
      const result = await sendChatMessage(token, conversationId, message);

      setMessages((currentMessages) => [
        ...currentMessages,
        result.userMessage,
        result.assistantMessage,
      ]);

      await refreshConversations(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al enviar mensaje");
      setInput(message);
    } finally {
      setLoadingChat(false);
    }
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[var(--lumora-bg)] text-[var(--lumora-fg)]">
        <div className="mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-6">
          <section className="lumora-fade w-full max-w-sm rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-7 shadow-sm">
            <div className="mb-8">
              <p className="mb-2 text-center text-xs font-semibold uppercase tracking-[0.24em] text-[var(--lumora-primary)]">
                Lumora
              </p>
              <h1 className="text-center text-2xl font-bold tracking-[-0.025em]">Iniciar sesión</h1>
              <p className="mt-3 text-center text-sm text-[var(--lumora-muted-fg)]">
                Consola privada de inteligencia por empresa.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--lumora-fg)]">
                  Correo
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full rounded-lg border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--lumora-fg)]">
                  Contraseña
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-lg border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                  required
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              
                {requiresTwoFactor && (
                  <label className="block" data-otp-login-field="true">
                    <span className="mb-2 block text-sm font-medium text-[var(--lumora-fg)]">Código OTP</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                      autoFocus
                      className="w-full rounded-lg border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                    />
                    <span className="mt-2 block text-xs text-[var(--lumora-muted-fg)]">
                      Ingresa el código de 6 dígitos de tu app Authenticator.
                    </span>
                  </label>
                )}

<button
                type="submit"
                disabled={loadingLogin}
                className="w-full rounded-lg bg-[var(--lumora-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingLogin ? "Ingresando..." : "Entrar"}
              </button>
            </form>
          </section>
        </div>
      </main>
    );
  }

  const monitoringUserCompanies = Array.from(
    new Map(
      monitoringUsers.map((monitoringUser) => [
        monitoringUser.company_slug,
        {
          id: monitoringUser.company_slug,
          name: monitoringUser.company_name,
          slug: monitoringUser.company_slug,
        },
      ]),
    ).values(),
  );

  const monitoringFilterCompanies = monitoringStats?.filter_companies?.length
    ? monitoringStats.filter_companies
    : monitoringUserCompanies.length
      ? monitoringUserCompanies
      : adminCompanies;


  const filteredMonitoringUsers = monitoringUsers.filter((monitoringUser) => {
    const isAdministrativeUser =
      monitoringUser.role === "SUPER_ADMIN" ||
      monitoringUser.role === "COMPANY_ADMIN";

    if (user?.role !== "SUPER_ADMIN" && isAdministrativeUser) {
      return false;
    }

    const searchValue = monitoringUserSearch.trim().toLowerCase();

    const matchesSearch =
      !searchValue ||
      monitoringUser.name.toLowerCase().includes(searchValue) ||
      monitoringUser.email.toLowerCase().includes(searchValue) ||
      monitoringUser.company_name.toLowerCase().includes(searchValue);

    const matchesCompany =
      monitoringCompanySlug === "all" ||
      monitoringUser.company_slug === monitoringCompanySlug;

    return matchesSearch && matchesCompany;
  });


  return (
    <main className="flex h-screen overflow-hidden bg-[var(--lumora-bg)] text-[var(--lumora-fg)]">
      <nav className="hidden h-screen w-[60px] shrink-0 flex-col items-center gap-[5px] border-r border-[var(--lumora-border)] bg-[var(--lumora-rail)] px-0 py-3 md:flex">
        <div className="mb-3 flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[var(--lumora-primary)] text-base font-bold text-[var(--lumora-primary-fg)]">
          L
        </div>

        <button
          type="button"
          onClick={() =>
            setSidebarCollapsed((current) => {
              const nextValue = !current;
              localStorage.setItem("lumora_sidebar_collapsed", String(nextValue));
              return nextValue;
            })
          }
          title={sidebarCollapsed ? "Mostrar barra lateral" : "Ocultar barra lateral"}
          className="mb-1 flex h-[42px] w-[42px] items-center justify-center rounded-xl text-[var(--lumora-muted-fg)] transition hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
        >
          {sidebarCollapsed ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
              <path d="M3 4h3v16H3z" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
              <path d="M18 4h3v16h-3z" />
            </svg>
          )}
        </button>

        {hasChatAccess && (
          <button
          type="button"
          onClick={() => setActiveView("chat")}
          title="Chat"
          className={`mb-1 flex h-[42px] w-[42px] items-center justify-center rounded-xl text-lg transition ${
            activeView === "chat"
              ? "bg-[var(--lumora-card)] text-[var(--lumora-fg)] shadow-sm"
              : "text-[var(--lumora-muted-fg)] hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
          }`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          </button>
        )}

        {hasMonitoringAccess && (
          <button
            type="button"
            onClick={() => {
              setActiveView("monitor");
              void refreshMonitoringData();
            }}
            title={ui.monitor}
              className={`mb-1 flex h-[42px] w-[42px] items-center justify-center rounded-xl text-lg transition ${
                activeView === "monitor"
                  ? "bg-[var(--lumora-card)] text-[var(--lumora-fg)] shadow-sm"
                  : "text-[var(--lumora-muted-fg)] hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
              </svg>
          </button>
        )}

        {hasAdminAccess && (
          <button
            type="button"
              onClick={handleOpenAdminPanel}
              title={ui.adminPanel}
              className={`mb-1 flex h-[42px] w-[42px] items-center justify-center rounded-xl text-lg transition ${
                activeView === "admin"
                  ? "bg-[var(--lumora-card)] text-[var(--lumora-fg)] shadow-sm"
                  : "text-[var(--lumora-muted-fg)] hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
          </button>
        )}

        <div className="flex-1" />

        <button
          type="button"
          onClick={() => setAppLang((current) => current === "es" ? "en" : "es")}
          title={appLang === "es" ? "Cambiar a inglés" : "Switch to Spanish"}
          className="flex h-9 w-[42px] items-center justify-center rounded-lg text-[11px] font-bold uppercase text-[var(--lumora-muted-fg)] transition hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
        >
          {appLang.toUpperCase()}
        </button>

        <button
          type="button"
          onClick={() =>
            setAppTheme((current) => {
              const nextTheme = current === "light" ? "dark" : "light";

              document.documentElement.setAttribute("data-lumora-theme", nextTheme);
              document.documentElement.classList.toggle("lumora-dark", nextTheme === "dark");
              localStorage.setItem("lumora_theme", nextTheme);

              return nextTheme;
            })
          }
          title={appTheme === "light" ? "Modo oscuro" : "Modo claro"}
          className="flex h-9 w-[42px] items-center justify-center rounded-lg text-[var(--lumora-muted-fg)] transition hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
        >
          {appTheme === "dark" ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
            </svg>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            localStorage.removeItem("opencode_chat_token");
            setUser(null);
            setToken("");
            setConversationId("");
            setConversations([]);
            setMessages([]);
          }}
          title="Cerrar sesión"
          className="flex h-[42px] w-[42px] items-center justify-center rounded-xl text-lg text-[var(--lumora-muted-fg)] transition hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="m16 17 5-5-5-5" />
            <path d="M21 12H9" />
          </svg>
        </button>
      </nav>

      <aside
        className={`hidden h-screen shrink-0 flex-col overflow-hidden bg-[var(--lumora-sidebar)] transition-all duration-200 ${
          activeView !== "chat" || !hasChatAccess ? "md:hidden" : "md:flex"
        } ${
          sidebarCollapsed
            ? "w-0 border-r-0"
            : "w-[300px] border-r border-[var(--lumora-border)]"
        }`}
      >
        {user && false ? (
          <>
            <div className="px-4 pb-3 pt-4">
              <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[var(--lumora-muted-fg)]">
                Empresa
              </p>

              <div className="relative">
                <select
                  value={selectedAdminSidebarCompanySlug}
                  onChange={(event) => setAdminSidebarCompanySlug(event.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 pr-8 text-sm font-medium text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                >
                  {adminCompanies.length === 0 && (
                    <option value={user?.company_slug || ""}>
                      {user?.company_name || user?.company_slug || "Mi empresa"}
                    </option>
                  )}

                  {monitoringFilterCompanies.map((company) => (
                    <option key={company.id} value={company.slug}>
                      {company.name}
                    </option>
                  ))}
                </select>

                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lumora-muted-fg)]">
                  ▾
                </span>
              </div>

              <div className="relative mt-3">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--lumora-muted-fg)]">
                  ⌕
                </span>
                <input
                  value={adminUserSearch}
                  onChange={(event) => setAdminUserSearch(event.target.value)}
                  placeholder={ui.searchUser}
                  className="h-9 w-full rounded-lg border border-[var(--lumora-input)] bg-[var(--lumora-card)] pl-9 pr-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between px-4 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--lumora-muted-fg)]">
              <span>{ui.users}</span>
              <span className="font-mono tracking-normal">
                {filteredAdminSidebarUsers.length}
              </span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
              {filteredAdminSidebarUsers.length === 0 && (
                <div className="mx-2 rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] px-3 py-3 text-sm text-[var(--lumora-muted-fg)]">
                  {ui.noUsers}
                </div>
              )}

              {filteredAdminSidebarUsers.map((adminUser) => (
                <div
                  key={adminUser.id}
                  className={`mb-1 rounded-xl px-3 py-2 transition ${
                    adminUser.id === user?.id
                      ? "bg-[var(--lumora-muted)]"
                      : "hover:bg-[var(--lumora-muted)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleAdminUserChats(adminUser.id)}
                    className="flex w-full items-center gap-3 text-left"
                    title="Mostrar u ocultar chats"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--lumora-muted)] text-[11px] font-semibold text-[var(--lumora-muted-fg)]">
                      {getInitials(adminUser.name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--lumora-fg)]">
                        {adminUser.name}
                      </p>
                      <p className="truncate text-[11px] text-[var(--lumora-muted-fg)]">
                        {adminUser.email}
                      </p>
                    </div>

                    <span className="shrink-0 text-[10px] text-[var(--lumora-muted-fg)]">
                      {(adminUser.recent_conversations || []).length > 0
                        ? expandedAdminUserIds.includes(adminUser.id)
                          ? "▾"
                          : "▸"
                        : ""}
                    </span>

                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        adminUser.active ? "bg-emerald-500" : "bg-neutral-400"
                      }`}
                    />
                  </button>

                  <div className="ml-11 mt-1 flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        adminUser.role === "SUPER_ADMIN" || adminUser.role === "COMPANY_ADMIN"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {formatRoleLabel(adminUser.role)}
                    </span>

                    <span className="text-[10px] font-medium text-[var(--lumora-muted-fg)]">
                      {adminUser.conversation_count || 0} chats
                    </span>
                  </div>

                  {expandedAdminUserIds.includes(adminUser.id) &&
                    (adminUser.recent_conversations || []).length > 0 && (
                    <div className="ml-11 mt-2 flex flex-col gap-1 border-l border-[var(--lumora-border)] pl-2">
                      {(adminUser.recent_conversations || [])
                        .filter((conversation) => !hiddenAdminConversationIds.includes(conversation.id))
                        .map((conversation) => (
                          <div key={conversation.id} className="relative">
                            <button
                              type="button"
                              onClick={() => void handleOpenAdminRecentConversation(conversation)}
                              className={`w-full rounded-lg px-2 py-1.5 pr-9 text-left text-xs transition ${
                                conversationId === conversation.id
                                  ? "bg-[var(--lumora-card)] text-[var(--lumora-primary)]"
                                  : "text-[var(--lumora-fg)] hover:bg-[var(--lumora-card)]"
                              }`}
                              title={getAdminConversationTitle(conversation)}
                            >
                              <p className="truncate font-medium">
                                {getAdminConversationTitle(conversation)}
                              </p>
                              <p className="mt-0.5 text-[10px] text-[var(--lumora-muted-fg)]">
                                {formatRelativeTime(conversation.updated_at)}
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                setOpenAdminConversationMenuId((current) =>
                                  current === conversation.id ? null : conversation.id,
                                );
                              }}
                              className="absolute right-1 top-1 z-[90] flex h-6 w-6 items-center justify-center rounded-md bg-[var(--lumora-card)] text-base leading-none text-[var(--lumora-muted-fg)] shadow-sm transition hover:bg-[var(--lumora-muted)] hover:text-[var(--lumora-fg)]"
                              aria-label="Opciones del chat"
                              title="Opciones"
                            >
                              ⋮
                            </button>

                            {openAdminConversationMenuId === conversation.id && (
                              <div
                                className="absolute right-0 top-7 z-[100] w-36 overflow-hidden rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] shadow-xl"
                                onClick={(event) => {
                                  event.stopPropagation();
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();

                                    const title = getAdminConversationTitle(conversation);
                                    setOpenAdminConversationMenuId(null);
                                    setAdminRenameConversationData({
                                      id: conversation.id,
                                      title,
                                    });
                                    setAdminRenameConversationTitle(title);
                                  }}
                                  className="block w-full px-3 py-2 text-left text-xs text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
                                >
                                  {ui.rename}
                                </button>

                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();

                                    setOpenAdminConversationMenuId(null);
                                    setAdminDeleteConversationData({
                                      id: conversation.id,
                                      title: getAdminConversationTitle(conversation),
                                    });
                                  }}
                                  className="block w-full px-3 py-2 text-left text-xs text-red-600 transition hover:bg-red-50"
                                >
                                  {appLang === "es" ? "Borrar" : "Delete"}
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--lumora-border)] px-4 py-3">
              <p className="truncate text-sm font-semibold text-[var(--lumora-fg)]">
                {user?.name}
              </p>
              <p className="truncate text-xs text-[var(--lumora-muted-fg)]">
                {selectedAdminSidebarCompany?.name || user?.company_name || user?.company_slug}
              </p>
            </div>
          </>
        ) : hasChatAccess ? (
          <>
            <div className="p-4">
              <button
                onClick={handleNewConversation}
                disabled={loadingChat}
                className="mb-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--lumora-border)] bg-[var(--lumora-card)] px-4 text-sm font-semibold text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="text-lg leading-none">+</span>
                {ui.newChat}
              </button>

              <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--lumora-muted-fg)]">
                Conversaciones
              </p>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
              {conversations.length === 0 && (
                <div className="mx-2 rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] px-3 py-3 text-sm text-[var(--lumora-muted-fg)]">
                  {ui.noConversations}
                </div>
              )}

              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`relative mb-1 rounded-lg px-3 py-3 text-sm transition ${
                    conversationId === conversation.id
                      ? "bg-[var(--lumora-muted)] text-[var(--lumora-fg)]"
                      : "text-[var(--lumora-fg)] hover:bg-[var(--lumora-muted)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenConversation(conversation.id)}
                    className="w-full text-left"
                  >
                    <p className="truncate font-semibold">
                      {conversation.title || ui.newChat}
                    </p>
                    <p className="mt-1 truncate text-xs text-[var(--lumora-muted-fg)]">
                      {conversationId === conversation.id
                        ? "hoy"
                        : formatRelativeTime(conversation.updated_at)}
                    </p>
                  </button>

                  <div className="absolute right-2 top-2 z-50">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();

                        setOpenConversationMenuId((current) =>
                          current === conversation.id ? null : conversation.id,
                        );
                      }}
                      className="rounded-lg px-2 py-1 text-lg leading-none text-[var(--lumora-muted-fg)] transition hover:bg-[var(--lumora-card)]"
                      aria-label="Opciones del chat"
                    >
                      ⋮
                    </button>

                    {openConversationMenuId === conversation.id && (
                      <div
                        className="absolute right-0 z-50 mt-2 w-36 overflow-hidden rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] shadow-xl"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                        }}
                      >
                        <button
                          type="button"
                          onPointerDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();

                            handleRenameConversation(
                              conversation.id,
                              conversation.title || ui.newChat,
                            );
                          }}
                          className="block w-full px-3 py-2 text-left text-xs text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
                        >
                          Renombrar
                        </button>

                        <button
                          type="button"
                          onPointerDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();

                            setOpenConversationMenuId(null);
                            handleDeleteConversation(
                              conversation.id,
                              conversation.title || ui.newChat,
                            );
                          }}
                          className="block w-full px-3 py-2 text-left text-xs text-red-600 transition hover:bg-red-50"
                        >
                          Borrar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--lumora-border)] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--lumora-muted)] text-[11px] font-semibold text-[var(--lumora-muted-fg)]">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[var(--lumora-fg)]">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-[var(--lumora-muted-fg)]">
                    {user.company_name || user.company_slug || "Sin empresa"}
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </aside>

      {activeView === "monitor" ? (
        <section className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-[var(--lumora-bg)]">
          <header className="shrink-0 border-b border-[var(--lumora-border)] bg-[var(--lumora-card)] px-5 py-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--lumora-fg)]">{ui.monitor}</p>
                <p className="mt-1 text-xs text-[var(--lumora-muted-fg)]">
                  {ui.monitorSub}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  value={monitoringCompanySlug}
                  onChange={(event) => {
                    setMonitoringCompanySlug(event.target.value);
                    setConversationId("");
                    setMessages([]);
                  }}
                  className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-xs text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                >
                  {canViewAllMonitoring && (
                    <option value="all">{appLang === "es" ? "Todas las empresas" : "All companies"}</option>
                  )}

                  {(monitoringStats?.filter_companies?.length
                    ? monitoringStats.filter_companies
                    : adminCompanies
                  ).map((company) => (
                    <option key={company.id} value={company.slug}>
                      {company.name}
                    </option>
                  ))}
                </select>

                <select
                  value={monitoringPeriod}
                  onChange={(event) =>
                    setMonitoringPeriod(event.target.value as "today" | "7d" | "30d" | "all")
                  }
                  className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-xs text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                >
                  <option value="today">{appLang === "es" ? "Hoy" : "Today"}</option>
                  <option value="7d">{appLang === "es" ? "Ultimos 7 dias" : "Last 7 days"}</option>
                  <option value="30d">{appLang === "es" ? "Ultimos 30 dias" : "Last 30 days"}</option>
                  <option value="all">{appLang === "es" ? "Todo" : "All time"}</option>
                </select>

                <button
                  type="button"
                  onClick={() => void refreshMonitoringData()}
                  disabled={monitoringLoading}
                  className="rounded-xl border border-[var(--lumora-border)] px-3 py-2 text-xs font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)] disabled:opacity-60"
                >
                  {monitoringLoading
                    ? appLang === "es" ? "Cargando..." : "Loading..."
                    : appLang === "es" ? "Actualizar" : "Refresh"}
                </button>
              </div>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <section className="mx-auto mb-5 grid h-[620px] max-h-[calc(100vh-135px)] max-w-7xl gap-4 overflow-hidden xl:grid-cols-[360px_minmax(0,1fr)]">
              <div className="flex min-h-0 flex-col rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-4 shadow-sm">
                <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[var(--lumora-muted-fg)]">
                  {appLang === "es" ? "Empresa" : "Company"}
                </p>

                <select
                  value={monitoringCompanySlug}
                  onChange={(event) => setMonitoringCompanySlug(event.target.value)}
                  className="mb-3 h-10 w-full rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                >
                  {canViewAllMonitoring && (
                    <option value="all">{appLang === "es" ? "Todas las empresas" : "All companies"}</option>
                  )}

                  {monitoringFilterCompanies.map((company) => (
                    <option key={company.id} value={company.slug}>
                      {company.name}
                    </option>
                  ))}
                </select>

                <input
                  value={monitoringUserSearch}
                  onChange={(event) => setMonitoringUserSearch(event.target.value)}
                  placeholder={appLang === "es" ? "Buscar usuario..." : "Search user..."}
                  className="mb-4 h-10 w-full rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 text-sm text-[var(--lumora-fg)] outline-none transition placeholder:text-[var(--lumora-muted-fg)] focus:border-[var(--lumora-primary)]"
                />

                <div className="mb-2 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--lumora-muted-fg)]">
                  <span>{appLang === "es" ? "Usuarios" : "Users"}</span>
                  <span>{filteredMonitoringUsers.length}</span>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                  {filteredMonitoringUsers.length === 0 ? (
                    <div className="rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-muted)] px-3 py-3 text-sm text-[var(--lumora-muted-fg)]">
                      {appLang === "es" ? "No hay usuarios para este filtro." : "No users for this filter."}
                    </div>
                  ) : (
                    filteredMonitoringUsers.map((monitoringUser) => (
                      <div key={monitoringUser.id} className="mb-2 rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-muted)] p-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--lumora-card)] text-[11px] font-bold text-[var(--lumora-muted-fg)]">
                            {getInitials(monitoringUser.name)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMonitoringUserIds((current) =>
                                  current.includes(monitoringUser.id)
                                    ? current.filter((id) => id !== monitoringUser.id)
                                    : [...current, monitoringUser.id],
                                )
                              }
                              className="flex w-full items-center justify-between gap-2 text-left"
                            >
                              <span className="truncate text-sm font-semibold text-[var(--lumora-fg)]">
                                {monitoringUser.name}
                              </span>

                              <span className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-[var(--lumora-primary)]" />
                                <span className="rounded-md border border-[var(--lumora-border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--lumora-muted-fg)]">
                                  {expandedMonitoringUserIds.includes(monitoringUser.id) ? "▾" : "▸"}
                                </span>
                              </span>
                            </button>

                            <p className="truncate text-xs text-[var(--lumora-muted-fg)]">
                              {monitoringUser.email}
                            </p>

                            <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                              <span className="rounded-md bg-[var(--lumora-card)] px-2 py-0.5 font-semibold text-[var(--lumora-muted-fg)]">
                                {formatRoleLabel(monitoringUser.role)}
                              </span>
                              <span className="rounded-md bg-[var(--lumora-card)] px-2 py-0.5 font-semibold text-[var(--lumora-muted-fg)]">
                                {monitoringUser.company_name}
                              </span>
                            </div>

                            <div className={`mt-3 space-y-1 ${expandedMonitoringUserIds.includes(monitoringUser.id) ? "" : "hidden"}`}>
                              {monitoringUser.recent_conversations.length === 0 ? (
                                <p className="text-xs text-[var(--lumora-muted-fg)]">
                                  {appLang === "es" ? "Sin chats recientes." : "No recent chats."}
                                </p>
                              ) : (
                                monitoringUser.recent_conversations.map((conversation) => (
                                  <button
                                    key={conversation.id}
                                    type="button"
                                    onClick={() =>
                                      void handleOpenAdminRecentConversation({
                                        id: conversation.id,
                                        title: conversation.title,
                                        updated_at: conversation.updated_at,
                                      })
                                    }
                                    className={`block w-full rounded-lg px-3 py-2 text-left text-xs transition ${
                                      conversationId === conversation.id
                                        ? "bg-[var(--lumora-card)] text-[var(--lumora-fg)]"
                                        : "text-[var(--lumora-muted-fg)] hover:bg-[var(--lumora-card)] hover:text-[var(--lumora-fg)]"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="truncate font-medium">
                                        {conversation.title || ui.newChat}
                                      </span>
                                      <span className="shrink-0 font-mono text-[10px]">
                                        {conversation.message_count} msg
                                      </span>
                                    </div>
                                  </button>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex min-h-0 flex-col rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] shadow-sm">
                <div className="flex shrink-0 items-center justify-between border-b border-[var(--lumora-border)] px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[var(--lumora-fg)]">
                      {currentConversation?.title || (conversationId ? ui.newChat : appLang === "es" ? "Selecciona un chat" : "Select a chat")}
                    </p>
                    <p className="mt-1 text-xs text-[var(--lumora-muted-fg)]">
                      {appLang === "es" ? "Vista de monitoreo en solo lectura." : "Read-only monitoring view."}
                    </p>
                  </div>

                  <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                    🔒 {appLang === "es" ? "Solo lectura" : "Read only"}
                  </span>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                  {!conversationId ? (
                    <div className="flex h-full items-center justify-center text-sm text-[var(--lumora-muted-fg)]">
                      {appLang === "es"
                        ? "Selecciona un usuario y un chat para revisar la conversación."
                        : "Select a user and chat to review the conversation."}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-[var(--lumora-muted-fg)]">
                      {appLang === "es" ? "Esta conversación no tiene mensajes." : "This conversation has no messages."}
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {messages.map((message, index) => (
                        <div key={message.id || index} className="flex gap-3">
                          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            message.role === "assistant"
                              ? "bg-[var(--lumora-primary)] text-[var(--lumora-primary-fg)]"
                              : "bg-[var(--lumora-muted)] text-[var(--lumora-muted-fg)]"
                          }`}>
                            {message.role === "assistant" ? "L" : "U"}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="mb-1 text-sm font-semibold text-[var(--lumora-fg)]">
                              {message.role === "assistant" ? "Lumora" : appLang === "es" ? "Usuario" : "User"}
                            </p>
                            <div className="whitespace-pre-wrap text-sm leading-6 text-[var(--lumora-fg)]">
                              {message.content}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="shrink-0 border-t border-[var(--lumora-border)] px-5 py-4">
                  <div className="rounded-xl bg-[var(--lumora-muted)] px-4 py-3 text-center text-sm text-[var(--lumora-muted-fg)]">
                    🔒 {appLang === "es"
                      ? "Estás viendo la conversación de otro usuario. No puedes escribir en este modo."
                      : "You are viewing another user's conversation. You cannot write in this mode."}
                  </div>
                </div>
              </div>
            </section>

            <div className="mx-auto grid max-w-6xl gap-4">
              <div className="grid gap-4 md:grid-cols-5">
                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <p className="text-xs font-medium text-[var(--lumora-muted-fg)]">{ui.companies}</p>
                  <p className="mt-3 text-3xl font-bold tracking-[-0.03em]">{monitorTotalCompanies}</p>
                </section>

                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <p className="text-xs font-medium text-[var(--lumora-muted-fg)]">{ui.usersTotal}</p>
                  <p className="mt-3 text-3xl font-bold tracking-[-0.03em]">{monitorTotalUsers}</p>
                  <p className="mt-2 text-xs text-[var(--lumora-muted-fg)]">{monitorActiveUsers} {ui.enabled}</p>
                </section>

                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <p className="text-xs font-medium text-[var(--lumora-muted-fg)]">{ui.activeUsers}</p>
                  <p className="mt-3 text-3xl font-bold tracking-[-0.03em]">{monitorActiveUsers}</p>
                  <p className="mt-2 text-xs text-[var(--lumora-muted-fg)]">{monitorInactiveUsers} {ui.disabled}</p>
                </section>

                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <p className="text-xs font-medium text-[var(--lumora-muted-fg)]">{ui.conversationsTotal}</p>
                  <p className="mt-3 text-3xl font-bold tracking-[-0.03em]">{monitorTotalConversations}</p>
                  <p className="mt-2 text-xs text-[var(--lumora-muted-fg)]">{ui.registered}</p>
                </section>

                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <p className="text-xs font-medium text-[var(--lumora-muted-fg)]">
                    {appLang === "es" ? "Mensajes" : "Messages"}
                  </p>
                  <p className="mt-3 text-3xl font-bold tracking-[-0.03em]">{monitorTotalMessages}</p>
                  <p className="mt-2 text-xs text-[var(--lumora-muted-fg)]">
                    {monitorUserMessages} / {monitorAssistantMessages}
                  </p>
                </section>
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-[var(--lumora-fg)]">{ui.usageByCompany}</h2>
                  <p className="mt-1 text-xs text-[var(--lumora-muted-fg)]">{appLang === "es" ? "Conversaciones y mensajes por empresa." : "Conversations and messages by company."}</p>

                  <div className="mt-5 grid gap-4">
                    {monitorRealUsageByCompany.map((company) => (
                      <div key={company.id}>
                        <div className="mb-2 flex justify-between text-xs">
                          <span className="font-semibold text-[var(--lumora-fg)]">{company.name}</span>
                          <span className="font-mono text-[var(--lumora-muted-fg)]">
                            {company.conversation_count} chats · {company.message_count} msg
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--lumora-muted)]">
                          <div
                            className="h-full rounded-full bg-[var(--lumora-primary)]"
                            style={{ width: `${Math.max(4, ((company.message_count || company.conversation_count || 0) / monitorMaxCompanyUsage) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}

                    {monitorRealUsageByCompany.length === 0 && (
                      <p className="text-sm text-[var(--lumora-muted-fg)]">{appLang === "es" ? "Todavía no hay actividad registrada." : "No activity registered yet."}</p>
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-[var(--lumora-fg)]">{ui.userStatus}</h2>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-3xl font-bold">{monitorActiveUsers}</span>
                    <span className="text-sm text-[var(--lumora-muted-fg)]">/ {monitorTotalUsers} {ui.enabled}</span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--lumora-muted)]">
                    <div
                      className="h-full rounded-full bg-[var(--lumora-primary)]"
                      style={{
                        width: `${monitorTotalUsers ? (monitorActiveUsers / monitorTotalUsers) * 100 : 0}%`,
                      }}
                    />
                  </div>

                  <div className="mt-5 grid gap-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[var(--lumora-primary)]" />
                        activos
                      </span>
                      <span className="font-mono text-[var(--lumora-muted-fg)]">{monitorActiveUsers}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-neutral-400" />
                        desactivados
                      </span>
                      <span className="font-mono text-[var(--lumora-muted-fg)]">{monitorInactiveUsers}</span>
                    </div>
                  </div>
                </section>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-[var(--lumora-fg)]">
                    {appLang === "es" ? "Usuarios más activos" : "Most active users"}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--lumora-muted-fg)]">
                    {appLang === "es" ? "Ordenados por cantidad de mensajes." : "Sorted by message count."}
                  </p>

                  <div className="mt-4 grid gap-3">
                    {monitorTopUsers.map((topUser) => (
                      <div key={topUser.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-muted)] px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--lumora-fg)]">{topUser.name}</p>
                          <p className="truncate text-xs text-[var(--lumora-muted-fg)]">{topUser.email}</p>
                          <p className="truncate text-[10px] text-[var(--lumora-muted-fg)]">{topUser.company_name}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-sm font-semibold text-[var(--lumora-fg)]">{topUser.message_count}</p>
                          <p className="text-[10px] text-[var(--lumora-muted-fg)]">
                            {topUser.conversation_count} chats
                          </p>
                        </div>
                      </div>
                    ))}

                    {monitorTopUsers.length === 0 && (
                      <p className="text-sm text-[var(--lumora-muted-fg)]">
                        {appLang === "es" ? "Todavía no hay usuarios con actividad." : "No user activity yet."}
                      </p>
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                  <h2 className="text-sm font-semibold text-[var(--lumora-fg)]">
                    {appLang === "es" ? "Chats recientes" : "Recent chats"}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--lumora-muted-fg)]">
                    {appLang === "es" ? "Últimas conversaciones con actividad." : "Latest conversations with activity."}
                  </p>

                  <div className="mt-4 grid gap-3">
                    {monitorRecentConversationsReal.slice(0, 6).map((conversation) => (
                      <button
                        type="button"
                        key={conversation.id}
                        onClick={() =>
                          void handleOpenAdminRecentConversation({
                            id: conversation.id,
                            title: conversation.title,
                            updated_at: conversation.updated_at,
                          })
                        }
                        className="w-full rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-muted)] px-3 py-2 text-left transition hover:border-[var(--lumora-primary)] hover:bg-[var(--lumora-card)]"
                        title={appLang === "es" ? "Abrir conversación" : "Open conversation"}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--lumora-fg)]">
                              {conversation.title || ui.newChat}
                            </p>
                            <p className="truncate text-xs text-[var(--lumora-muted-fg)]">
                              {conversation.user_name} · {conversation.company_name}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--lumora-muted-fg)]">
                            {conversation.message_count} msg
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] text-[var(--lumora-muted-fg)]">
                          {formatRelativeTime(conversation.updated_at)}
                        </p>
                      </button>
                    ))}

                    {monitorRecentConversationsReal.length === 0 && (
                      <p className="text-sm text-[var(--lumora-muted-fg)]">
                        {appLang === "es" ? "Todavía no hay chats recientes." : "No recent chats yet."}
                      </p>
                    )}
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-[var(--lumora-fg)]">{ui.recentQuestions}</h2>
                <p className="mt-1 text-xs text-[var(--lumora-muted-fg)]">
                  {ui.recentQuestionsSub}
                </p>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="border-b border-[var(--lumora-border)] text-[10.5px] uppercase tracking-[0.08em] text-[var(--lumora-muted-fg)]">
                      <tr>
                        <th className="py-3">{ui.chatQuestion}</th>
                        <th className="py-3">Usuario</th>
                        <th className="py-3">Empresa</th>
                        <th className="py-3">{appLang === "es" ? "Veces" : "Times"}</th>
                        <th className="py-3">{ui.lastActivity}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monitorTopQuestionsReal.map((conversation, index) => (
                        <tr
                          key={`${conversation.conversation_id}-${index}`}
                          onClick={() =>
                            void handleOpenAdminRecentConversation({
                              id: conversation.conversation_id,
                              title: conversation.conversation_title,
                              updated_at: conversation.last_asked_at,
                            })
                          }
                          className="cursor-pointer border-b border-[var(--lumora-border)] transition hover:bg-[var(--lumora-muted)]"
                          title={appLang === "es" ? "Abrir conversación" : "Open conversation"}
                        >
                          <td className="py-3 font-medium text-[var(--lumora-fg)]">{conversation.question}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{conversation.user_name}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{conversation.company_name || conversation.company_slug}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{`${conversation.count} ${appLang === "es" ? "veces" : "times"}`}</td>
                          <td className="py-3 font-mono text-xs text-[var(--lumora-muted-fg)]">{formatRelativeTime(conversation.last_asked_at)}</td>
                        </tr>
                      ))}

                      {monitorTopQuestionsReal.length === 0 && (
                        <tr>
                          <td className="py-4 text-[var(--lumora-muted-fg)]" colSpan={5}>
                            {appLang === "es" ? "Todavía no hay conversaciones recientes." : "No recent conversations yet."}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </section>
      ) : activeView === "admin" && hasAdminAccess ? (
        <section className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-[var(--lumora-bg)]">
          <header className="h-[57px] shrink-0 border-b border-[var(--lumora-border)] bg-[var(--lumora-card)] px-5 py-3">
            <p className="text-sm font-semibold text-[var(--lumora-fg)]">{ui.adminPanel}</p>
            <p className="mt-1 text-sm font-medium text-[var(--lumora-fg)]">
              {ui.adminPanelSub}
            </p>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <div className="mx-auto grid max-w-6xl gap-6">
              {adminError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {adminError}
                </div>
              )}

              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <h2 className="text-lg font-semibold">{ui.createCompanyBrand}</h2>

                <form onSubmit={handleCreateAdminCompany} className="mt-4 grid gap-3 md:grid-cols-4">
                  <input name="name" placeholder="Nombre" required className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]" />
                  <input name="business_name" placeholder="Razón social" className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]" />
                  <input name="commercial_name" placeholder="Nombre comercial" className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]" />
                  <input name="slug" placeholder="slug, ejemplo: cds" className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]" />

                  <button disabled={adminLoading} className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:opacity-60 md:col-span-4">
                    Crear empresa
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <h2 className="text-lg font-semibold">{ui.companiesBrands}</h2>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-[var(--lumora-muted-fg)]">
                      <tr>
                        <th className="py-2">{ui.name}</th>
                        <th className="py-2">{ui.slug}</th>
                        <th className="py-2">{ui.folder}</th>
                        <th className="py-2">{ui.status}</th>
                        <th className="py-2">{ui.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminCompanies.map((company) => (
                        <tr key={company.id} className="border-t border-[var(--lumora-border)]">
                          <td className="py-3">{company.name}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{company.slug}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">docs/{company.docs_path}</td>
                          <td className="py-3">
                            {company.active ? (
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{ui.activeStatus}</span>
                            ) : (
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">{ui.inactiveStatus}</span>
                            )}
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditAdminCompany(company)}
                                className="rounded-lg border border-[var(--lumora-border)] px-3 py-1 text-xs text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
                              >
                                Editar
                              </button>

                              {company.active && company.slug !== "cds" && (
                                <button
                                  type="button"
                                  onClick={() => handleDisableAdminCompany(company.id, company.name)}
                                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 transition hover:bg-amber-100"
                                >
                                  Desactivar
                                </button>
                              )}

                              {!company.active && (
                                <button
                                  type="button"
                                  onClick={() => handleActivateAdminCompany(company.id, company.name)}
                                  className="rounded-lg border border-cyan-700 px-3 py-1 text-xs text-[var(--lumora-primary)] transition hover:bg-cyan-950"
                                >
                                  Reactivar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <h2 className="text-lg font-semibold">{ui.aiSettingsByCompany}</h2>
                <p className="mt-1 text-sm text-[var(--lumora-muted-fg)]">
                  {ui.aiSettingsSub}
                </p>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-[var(--lumora-muted-fg)]">
                      <tr>
                        <th className="py-2">{ui.company}</th>
                        <th className="py-2">{ui.model}</th>
                        <th className="py-2">{ui.assistant}</th>
                        <th className="py-2">{ui.status}</th>
                        <th className="py-2">{ui.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminAiSettings.map((settings) => (
                        <tr key={settings.id} className="border-t border-[var(--lumora-border)]">
                          <td className="py-3">
                            <p>{settings.company_name}</p>
                            <p className="text-xs text-[var(--lumora-muted-fg)]">{settings.company_slug}</p>
                          </td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{settings.default_model}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{settings.assistant_name}</td>
                          <td className="py-3">
                            {settings.company_active ? (
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{ui.activeStatus}</span>
                            ) : (
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">{ui.inactiveStatus}</span>
                            )}
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => handleEditAdminAiSettings(settings)}
                              className="rounded-lg border border-[var(--lumora-border)] px-3 py-1 text-xs text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
                            >
                              Editar IA
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>


              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">{ui.companyDocuments}</h2>
                    <p className="mt-1 text-sm text-[var(--lumora-muted-fg)]">
                      {ui.companyDocumentsSub}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      refreshAdminDocuments();
                      refreshAdminDeletedDocuments();
                    }}
                    disabled={adminLoading || !adminDocumentsCompanySlug}
                    className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)] disabled:opacity-60"
                  >
                    Actualizar
                  </button>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <select
                    value={adminDocumentsCompanySlug}
                    onChange={(event) => setAdminDocumentsCompanySlug(event.target.value)}
                    className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                  >
                    <option value="">{ui.selectCompany}</option>
                    {adminCompanies.map((company) => (
                      <option key={company.id} value={company.slug}>
                        {company.name} {company.active ? "" : "(inactiva)"}
                      </option>
                    ))}
                  </select>

                  <form onSubmit={handleUploadAdminDocument} className="grid gap-3 md:col-span-2 md:grid-cols-[1fr_auto]">
                    <input
                      name="file"
                      type="file"
                      accept=".pdf,.txt,.md,.docx,.xlsx,.pptx"
                      className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none file:mr-4 file:rounded-lg file:border-0 file:bg-[var(--lumora-muted)] file:px-3 file:py-1 file:text-sm file:text-[var(--lumora-fg)] focus:border-[var(--lumora-primary)]"
                    />

                    <button
                      disabled={adminLoading || !adminDocumentsCompanySlug}
                      className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:opacity-60"
                    >
                      Subir documento
                    </button>
                  </form>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-[var(--lumora-muted-fg)]">
                      <tr>
                        <th className="py-2">{ui.document}</th>
                        <th className="py-2">{ui.route}</th>
                        <th className="py-2">{ui.type}</th>
                        <th className="py-2">{ui.size}</th>
                        <th className="py-2">{ui.updated}</th>
                        <th className="py-2">{ui.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminDocuments.map((document) => (
                        <tr key={document.relativePath} className="border-t border-[var(--lumora-border)]">
                          <td className="py-3">{document.name}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{document.relativePath}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{document.extension}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{formatFileSize(document.size)}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">
                            {new Date(document.updated_at).toLocaleString()}
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => handleDeleteAdminDocument(document.relativePath)}
                              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100"
                            >
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      ))}

                      {adminDocuments.length === 0 && (
                        <tr className="border-t border-[var(--lumora-border)]">
                          <td className="py-4 text-[var(--lumora-muted-fg)]" colSpan={6}>
                            No hay documentos para esta empresa.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>


              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">{ui.deletedDocuments}</h2>
                    <p className="mt-1 text-sm text-[var(--lumora-muted-fg)]">
                      {ui.deletedDocumentsSub}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => refreshAdminDeletedDocuments()}
                    disabled={adminLoading || !adminDocumentsCompanySlug}
                    className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)] disabled:opacity-60"
                  >
                    Actualizar eliminados
                  </button>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-[var(--lumora-muted-fg)]">
                      <tr>
                        <th className="py-2">{ui.document}</th>
                        <th className="py-2">Ruta tempos</th>
                        <th className="py-2">{ui.type}</th>
                        <th className="py-2">{ui.size}</th>
                        <th className="py-2">Eliminado / movido</th>
                        <th className="py-2">{ui.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminDeletedDocuments.map((document) => (
                        <tr key={document.relativePath} className="border-t border-[var(--lumora-border)]">
                          <td className="py-3">{document.name}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{document.relativePath}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{document.extension}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{formatFileSize(document.size)}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">
                            {new Date(document.updated_at).toLocaleString()}
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => handleRestoreAdminDocument(document.relativePath)}
                              className="rounded-lg border border-cyan-700 px-3 py-1 text-xs text-[var(--lumora-primary)] transition hover:bg-cyan-950"
                            >
                              Restaurar
                            </button>
                          </td>
                        </tr>
                      ))}

                      {adminDeletedDocuments.length === 0 && (
                        <tr className="border-t border-[var(--lumora-border)]">
                          <td className="py-4 text-[var(--lumora-muted-fg)]" colSpan={6}>
                            No hay documentos eliminados para esta empresa.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <h2 className="text-lg font-semibold">{ui.createUser}</h2>

                <form onSubmit={handleCreateAdminUser} className="mt-4 grid gap-3 md:grid-cols-5">
                  <input name="name" placeholder="Nombre" required className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]" />
                  <input name="email" type="email" placeholder="Correo" required className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]" />
                  <input name="password" type="password" placeholder="Contraseña" required className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]" />

                  <select name="companySlug" required className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]">
                    {adminCompanies.filter((company) => company.active).map((company) => (
                      <option key={company.id} value={company.slug}>
                        {company.name}
                      </option>
                    ))}
                  </select>

                  <select name="role" defaultValue="USER" className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-3 py-2 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]">
                    <option value="USER">USER</option>
                    <option value="MONITOR">MONITOR</option>
                    <option value="MONITOR_GLOBAL">MONITOR_GLOBAL</option>
                    <option value="COMPANY_ADMIN">COMPANY_ADMIN</option>
                    {user?.role === "SUPER_ADMIN" && (
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    )}
                  </select>

                  <button disabled={adminLoading} className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:opacity-60 md:col-span-5">
                    Crear usuario
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-sm">
                <h2 className="text-lg font-semibold">{ui.users}</h2>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase text-[var(--lumora-muted-fg)]">
                      <tr>
                        <th className="py-2">{ui.name}</th>
                        <th className="py-2">{ui.email}</th>
                        <th className="py-2">{ui.company}</th>
                        <th className="py-2">{ui.role}</th>
                        <th className="py-2">{ui.status}</th>
                        <th className="py-2">{ui.twoFactor}</th>
                        <th className="py-2">{ui.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminUsers.map((adminUser) => (
                        <tr key={adminUser.id} className="border-t border-[var(--lumora-border)]">
                          <td className="py-3">{adminUser.name}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{adminUser.email}</td>
                          <td className="py-3 text-[var(--lumora-muted-fg)]">{adminUser.company_name}</td>
                          <td className="py-3">{adminUser.role}</td>
                          <td className="py-3">
                            {adminUser.active ? (
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{ui.activeUserStatus}</span>
                            ) : (
                              <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">{ui.inactiveUserStatus}</span>
                            )}
                          </td>
                          <td className="py-3">
                            {adminUser.two_factor_enabled ? (
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{ui.activeUserStatus}</span>
                            ) : (
                              <span className="text-[var(--lumora-muted-fg)]">{ui.inactiveUserStatus}</span>
                            )}
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditAdminUser(adminUser)}
                                className="rounded-lg border border-[var(--lumora-border)] px-3 py-1 text-xs text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
                              >
                                Editar
                              </button>

                              <button
                                type="button"
                                onClick={() => handleResetPasswordAdminUser(adminUser)}
                                className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700 transition hover:bg-violet-100"
                              >
                                Restablecer contraseña
                              </button>

                              {user?.role === "SUPER_ADMIN" && (
                                adminUser.two_factor_enabled ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDisableAdminUserTwoFactor(adminUser)}
                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100"
                                  >
                                    Desactivar 2FA
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleEnableAdminUserTwoFactor(adminUser)}
                                    className="rounded-lg border border-cyan-700 px-3 py-1 text-xs text-[var(--lumora-primary)] transition hover:bg-cyan-950"
                                  >
                                    Activar 2FA
                                  </button>
                                )
                              )}

                              {adminUser.id !== user.id && (
                                adminUser.active ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAdminUser(adminUser.id, adminUser.name)}
                                    className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 transition hover:bg-amber-100"
                                  >
                                    Desactivar
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleActivateAdminUser(adminUser.id, adminUser.name)}
                                    className="rounded-lg border border-cyan-700 px-3 py-1 text-xs text-[var(--lumora-primary)] transition hover:bg-cyan-950"
                                  >
                                    Reactivar
                                  </button>
                                )
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </section>
      ) : (
      <section className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-[var(--lumora-bg)]">
        <header className="h-[57px] shrink-0 border-b border-[var(--lumora-border)] bg-[var(--lumora-card)] px-5 py-3">
          <p className="text-sm text-[var(--lumora-muted-fg)]">{ui.activeConversation}</p>
          <p className="mt-0.5 truncate text-[14.5px] font-semibold text-[var(--lumora-fg)]">
            {currentConversation?.title || ui.newChat}
          </p>
          <p className="mt-1 text-xs text-[var(--lumora-muted-fg)]">
            {currentConversation
              ? `Usada ${formatRelativeTime(currentConversation.updated_at)}`
              : "Activa"}
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto flex max-w-[760px] flex-col gap-5">
            {messages.length === 0 && (
              <div className="rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-6 text-center text-[var(--lumora-muted-fg)] shadow-sm">
                {ui.firstMessage}
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={`${message.id}-${index}`}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-2xl rounded-2xl bg-[var(--lumora-primary)] px-5 py-4 text-[var(--lumora-primary-fg)] shadow-sm"
                    : "mr-auto max-w-2xl rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] px-5 py-4 text-[var(--lumora-fg)] shadow-sm"
                }
              >
                <p className="mb-2 text-xs font-semibold uppercase opacity-70">
                  {message.role === "user" ? "Tú" : `Asistente ${user?.company_name || "interno"}`}
                </p>
                <div className="leading-7">
                  {message.role === "assistant" ? (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        table: ({ children }) => (
                          <div className="my-4 overflow-x-auto rounded-xl border border-[var(--lumora-border)]">
                            <table className="w-full border-collapse text-sm">
                              {children}
                            </table>
                          </div>
                        ),
                        th: ({ children }) => (
                          <th className="border border-[var(--lumora-border)] bg-[var(--lumora-muted)] px-3 py-2 text-left font-semibold">
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td className="border border-[var(--lumora-border)] px-3 py-2 align-top">
                            {children}
                          </td>
                        ),
                        ul: ({ children }) => (
                          <ul className="my-3 list-disc space-y-1 pl-6">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="my-3 list-decimal space-y-1 pl-6">
                            {children}
                          </ol>
                        ),
                        p: ({ children }) => (
                          <p className="mb-3 last:mb-0">
                            {children}
                          </p>
                        ),
                        strong: ({ children }) => (
                          <strong className="font-semibold text-[var(--lumora-fg)]">
                            {children}
                          </strong>
                        ),
                        code: ({ children }) => (
                          <code className="rounded bg-[var(--lumora-muted)] px-1.5 py-0.5 text-[var(--lumora-primary)]">
                            {children}
                          </code>
                        ),
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  ) : (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                </div>
              </div>
            ))}

            {loadingChat && (
              <div className="mr-auto max-w-2xl rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] px-5 py-4 text-[var(--lumora-muted-fg)] shadow-sm">
                {`Asistente ${user?.company_name || "interno"} ${ui.assistantTyping}`}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        <form
          onSubmit={handleSendMessage}
          className="shrink-0 border-t border-[var(--lumora-border)] bg-[var(--lumora-card)] px-5 py-3"
        >
          <div className="mx-auto flex max-w-[760px] gap-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={ui.writeMessage}
              className="flex-1 rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              disabled={loadingChat}
            />
            <button
              type="submit"
              disabled={loadingChat || !input.trim()}
              className="rounded-xl bg-[var(--lumora-primary)] px-6 py-3 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Enviar
            </button>
          </div>

          {error && (
            <div className="mx-auto mt-3 max-w-4xl rounded-xl border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">
              {error}
            </div>
          )}
        </form>
      </section>
      )}
      {renameConversationData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">Renombrar chat</h2>
            <p className="mt-1 text-sm text-[var(--lumora-muted-fg)]">
              Escribe el nuevo nombre de la conversación.
            </p>

            <input
              value={renameConversationTitle}
              onChange={(event) => setRenameConversationTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  void handleConfirmRenameConversation();
                }

                if (event.key === "Escape") {
                  setRenameConversationData(null);
                  setRenameConversationTitle("");
                }
              }}
              className="mt-4 w-full rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              autoFocus
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRenameConversationData(null);
                  setRenameConversationTitle("");
                }}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmRenameConversation()}
                disabled={loadingChat}
                className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConversationData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">Borrar chat</h2>
            <p className="mt-2 text-sm text-[var(--lumora-muted-fg)]">
              ¿Seguro que quieres borrar este chat de tu vista?
            </p>
            <p className="mt-2 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-[var(--lumora-muted-fg)]">
              {deleteConversationData.title}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConversationData(null)}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmDeleteConversation()}
                disabled={loadingChat}
                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-[var(--lumora-fg)] transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Borrar de mi vista
              </button>
            </div>
          </div>
        </div>
      )}

      {editCompanyData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">Editar empresa</h2>
            <p className="mt-1 text-sm text-[var(--lumora-muted-fg)]">
              Actualiza los datos de la empresa o marca.
            </p>

            <div className="mt-4 grid gap-3">
              <input
                value={editCompanyForm.name}
                onChange={(event) =>
                  setEditCompanyForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Nombre"
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />

              <input
                value={editCompanyForm.business_name}
                onChange={(event) =>
                  setEditCompanyForm((current) => ({ ...current, business_name: event.target.value }))
                }
                placeholder="Razón social"
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />

              <input
                value={editCompanyForm.commercial_name}
                onChange={(event) =>
                  setEditCompanyForm((current) => ({ ...current, commercial_name: event.target.value }))
                }
                placeholder="Nombre comercial"
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />

              <input
                value={editCompanyForm.slug}
                onChange={(event) =>
                  setEditCompanyForm((current) => ({ ...current, slug: event.target.value }))
                }
                placeholder="slug"
                disabled={editCompanyData.slug === "cds"}
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)] disabled:cursor-not-allowed disabled:opacity-60"
              />

              {editCompanyData.slug === "cds" && (
                <p className="text-xs text-[var(--lumora-muted-fg)]">
                  La empresa principal CDS no permite cambiar el slug desde el panel.
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditCompanyData(null)}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void handleUpdateAdminCompany()}
                disabled={adminLoading}
                className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Guardar empresa
              </button>
            </div>
          </div>
        </div>
      )}


      {twoFactorSetupData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <section className="w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">2FA activado</h2>
            <p className="mt-2 text-sm text-[var(--lumora-muted-fg)]">
              Configura este secreto en Google Authenticator, Microsoft Authenticator o Authy para el usuario:
            </p>

            <p className="mt-3 rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-3 text-sm text-neutral-200">
              {twoFactorSetupData.email}
            </p>

            <div className="mt-4 flex flex-col items-center rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-4">
              <p className="mb-3 text-center text-sm text-[var(--lumora-muted-fg)]">
                Escanea este código con Google Authenticator, Microsoft Authenticator o Authy.
              </p>

              <div className="rounded-xl bg-white p-3">
                <QRCodeCanvas
                  value={twoFactorSetupData.otpauth_url}
                  size={190}
                  includeMargin
                />
              </div>
            </div>

            <label className="mt-4 block">
              <span className="mb-2 block text-sm text-[var(--lumora-muted-fg)]">Secreto OTP</span>
              <textarea
                readOnly
                value={twoFactorSetupData.secret}
                className="h-20 w-full rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />
            </label>

            <label className="mt-4 block">
              <span className="mb-2 block text-sm text-[var(--lumora-muted-fg)]">URI OTP Auth</span>
              <textarea
                readOnly
                value={twoFactorSetupData.otpauth_url}
                className="h-28 w-full rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />
            </label>

            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Guarda este secreto ahora. Después solo podrás desactivar y volver a activar 2FA para generar uno nuevo.
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setTwoFactorSetupData(null)}
                className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Entendido
              </button>
            </div>
          </section>
        </div>
      )}

      {adminConfirmAction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">
              {adminConfirmAction.type === "disableCompany" && "Desactivar empresa"}
              {adminConfirmAction.type === "activateCompany" && "Reactivar empresa"}
              {adminConfirmAction.type === "disableUser" && "Desactivar usuario"}
              {adminConfirmAction.type === "activateUser" && "Reactivar usuario"}
              {adminConfirmAction.type === "deleteDocument" && "Eliminar documento"}
              {adminConfirmAction.type === "disableTwoFactor" && "Desactivar 2FA"}
            </h2>

            <p className="mt-2 text-sm text-[var(--lumora-muted-fg)]">
              {adminConfirmAction.type === "disableCompany" &&
                "Seguro que quieres desactivar esta empresa?"}
              {adminConfirmAction.type === "activateCompany" &&
                "Seguro que quieres reactivar esta empresa?"}
              {adminConfirmAction.type === "disableUser" &&
                "Seguro que quieres desactivar este usuario?"}
              {adminConfirmAction.type === "activateUser" &&
                "Seguro que quieres reactivar este usuario?"}
            </p>

            <p className="mt-3 rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-muted)] px-3 py-2 text-sm text-[var(--lumora-fg)]">
              {adminConfirmAction.name}
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdminConfirmAction(null)}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmAdminAction()}
                disabled={adminLoading}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  adminConfirmAction.type.includes("disable") || adminConfirmAction.type === "deleteDocument"
                    ? "bg-amber-500 text-white hover:bg-amber-600"
                    : "bg-[var(--lumora-primary)] text-[var(--lumora-primary-fg)] hover:opacity-90"
                }`}
              >
                {adminConfirmAction.type === "disableCompany" && "Desactivar empresa"}
                {adminConfirmAction.type === "activateCompany" && "Reactivar empresa"}
                {adminConfirmAction.type === "disableUser" && "Desactivar usuario"}
                {adminConfirmAction.type === "activateUser" && "Reactivar usuario"}
                {adminConfirmAction.type === "deleteDocument" && "Eliminar documento"}
                {adminConfirmAction.type === "disableTwoFactor" && "Desactivar 2FA"}

              </button>
            </div>
          </div>
        </div>
      )}

      {editUserData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">Editar usuario</h2>
            <p className="mt-1 text-sm text-[var(--lumora-muted-fg)]">
              Actualiza nombre, correo, empresa o rol.
            </p>

            <div className="mt-4 grid gap-3">
              <input
                value={editUserForm.name}
                onChange={(event) =>
                  setEditUserForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Nombre"
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />

              <input
                value={editUserForm.email}
                onChange={(event) =>
                  setEditUserForm((current) => ({ ...current, email: event.target.value }))
                }
                placeholder="Correo"
                type="email"
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />

              <select
                value={editUserForm.companySlug}
                onChange={(event) =>
                  setEditUserForm((current) => ({ ...current, companySlug: event.target.value }))
                }
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              >
                {adminCompanies.filter((company) => company.active).map((company) => (
                  <option key={company.id} value={company.slug}>
                    {company.name}
                  </option>
                ))}
              </select>

              <select
                value={editUserForm.role}
                onChange={(event) =>
                  setEditUserForm((current) => ({ ...current, role: event.target.value }))
                }
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              >
                <option value="USER">USER</option>
                <option value="MONITOR">MONITOR</option>
                <option value="MONITOR_GLOBAL">MONITOR_GLOBAL</option>
                <option value="COMPANY_ADMIN">COMPANY_ADMIN</option>
                {user?.role === "SUPER_ADMIN" && (
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                )}
              </select>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditUserData(null)}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void handleUpdateAdminUser()}
                disabled={adminLoading}
                className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Guardar usuario
              </button>
            </div>
          </div>
        </div>
      )}

      {resetPasswordData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">{ui.resetPassword}</h2>
            <p className="mt-2 text-sm text-[var(--lumora-muted-fg)]">
              Usuario: {resetPasswordData.name}
            </p>

            <div className="mt-4 grid gap-3">
              <input
                value={resetPasswordForm.password}
                onChange={(event) =>
                  setResetPasswordForm((current) => ({ ...current, password: event.target.value }))
                }
                placeholder="Nueva contraseña"
                type="password"
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />

              <input
                value={resetPasswordForm.confirmPassword}
                onChange={(event) =>
                  setResetPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))
                }
                placeholder="Confirmar nueva contraseña"
                type="password"
                className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetPasswordData(null)}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmResetPasswordAdminUser()}
                disabled={adminLoading}
                className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Guardar contraseña
              </button>
            </div>
          </div>
        </div>
      )}

      {editAiSettingsData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">Editar configuración IA</h2>
            <p className="mt-1 text-sm text-[var(--lumora-muted-fg)]">
              Empresa: {editAiSettingsData.company_name}
            </p>

            <div className="mt-4 grid gap-3">
              <label className="grid gap-1 text-sm text-[var(--lumora-muted-fg)]">
                Modelo IA
                <select
                  value={editAiSettingsForm.default_model}
                  onChange={(event) =>
                    setEditAiSettingsForm((current) => ({
                      ...current,
                      default_model: event.target.value,
                    }))
                  }
                  className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                >
                  <option value="opencode/big-pickle">opencode/big-pickle</option>
                  <option value="opencode/deepseek-v4-flash-free">opencode/deepseek-v4-flash-free</option>
                  <option value="opencode/mimo-v2.5-free">opencode/mimo-v2.5-free</option>
                  <option value="opencode/nemotron-3-ultra-free">opencode/nemotron-3-ultra-free</option>
                  <option value="opencode/north-mini-code-free">opencode/north-mini-code-free</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm text-[var(--lumora-muted-fg)]">
                Nombre del asistente
                <input
                  value={editAiSettingsForm.assistant_name}
                  onChange={(event) =>
                    setEditAiSettingsForm((current) => ({
                      ...current,
                      assistant_name: event.target.value,
                    }))
                  }
                  className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                />
              </label>

              <label className="grid gap-1 text-sm text-[var(--lumora-muted-fg)]">
                Rol / personalidad
                <textarea
                  value={editAiSettingsForm.assistant_role}
                  onChange={(event) =>
                    setEditAiSettingsForm((current) => ({
                      ...current,
                      assistant_role: event.target.value,
                    }))
                  }
                  rows={4}
                  className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                />
              </label>

              <label className="grid gap-1 text-sm text-[var(--lumora-muted-fg)]">
                Tono
                <textarea
                  value={editAiSettingsForm.assistant_tone}
                  onChange={(event) =>
                    setEditAiSettingsForm((current) => ({
                      ...current,
                      assistant_tone: event.target.value,
                    }))
                  }
                  rows={2}
                  className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                />
              </label>

              <label className="grid gap-1 text-sm text-[var(--lumora-muted-fg)]">
                Reglas internas
                <textarea
                  value={editAiSettingsForm.assistant_rules}
                  onChange={(event) =>
                    setEditAiSettingsForm((current) => ({
                      ...current,
                      assistant_rules: event.target.value,
                    }))
                  }
                  rows={5}
                  className="rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditAiSettingsData(null)}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() => void handleUpdateAdminAiSettings()}
                disabled={adminLoading}
                className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Guardar IA
              </button>
            </div>
          </div>
        </div>
      )}

      {adminRenameConversationData && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">
              {appLang === "es" ? "Renombrar chat" : "Rename chat"}
            </h2>

            <p className="mt-2 text-sm text-[var(--lumora-muted-fg)]">
              {appLang === "es"
                ? "Este cambio solo actualiza el nombre visible en esta vista."
                : "This only updates the visible name in this view."}
            </p>

            <input
              value={adminRenameConversationTitle}
              onChange={(event) => setAdminRenameConversationTitle(event.target.value)}
              autoFocus
              className="mt-4 w-full rounded-xl border border-[var(--lumora-input)] bg-[var(--lumora-card)] px-4 py-3 text-sm text-[var(--lumora-fg)] outline-none transition focus:border-[var(--lumora-primary)]"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdminRenameConversationData(null);
                  setAdminRenameConversationTitle("");
                }}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                {appLang === "es" ? "Cancelar" : "Cancel"}
              </button>

              <button
                type="button"
                onClick={confirmRenameAdminConversationFromModal}
                className="rounded-xl bg-[var(--lumora-primary)] px-4 py-2 text-sm font-semibold text-[var(--lumora-primary-fg)] transition hover:opacity-90"
              >
                {appLang === "es" ? "Guardar" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}

      {adminDeleteConversationData && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[var(--lumora-border)] bg-[var(--lumora-card)] p-5 shadow-2xl">
            <h2 className="text-lg font-semibold text-[var(--lumora-fg)]">
              {appLang === "es" ? "Borrar chat" : "Delete chat"}
            </h2>

            <p className="mt-2 text-sm text-[var(--lumora-muted-fg)]">
              {appLang === "es"
                ? "Este chat se quitará de tu vista."
                : "This chat will be removed from your view."}
            </p>

            <p className="mt-4 rounded-xl border border-[var(--lumora-border)] bg-[var(--lumora-muted)] px-3 py-2 text-sm text-[var(--lumora-fg)]">
              {adminDeleteConversationData.title}
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdminDeleteConversationData(null)}
                className="rounded-xl border border-[var(--lumora-border)] px-4 py-2 text-sm font-medium text-[var(--lumora-fg)] transition hover:bg-[var(--lumora-muted)]"
              >
                {appLang === "es" ? "Cancelar" : "Cancel"}
              </button>

              <button
                type="button"
                onClick={confirmDeleteAdminConversationFromModal}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                {appLang === "es" ? "Borrar" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
