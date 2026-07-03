export const API_URL = "http://localhost:3002";

export interface User {
  id: string;
  name: string;
  email: string;
  two_factor_enabled?: boolean;
  conversation_count?: number;
  recent_conversations?: Array<{
    id: string;
    title: string | null;
    updated_at: string;
  }>;
  role: string;
  status: string;
  active?: boolean;
  company_id?: string;
  company_name?: string;
  company_slug?: string;
  role_id?: string;
  permissions?: string[];
}

export interface LoginResponse {
  access_token?: string;
  user?: User;
  requires_2fa?: boolean;
  message?: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  model: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | string;
  content: string;
  created_at: string;
}

export async function login(email: string, password: string, otp?: string): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password, otp }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al iniciar sesión");
  }

  return data;
}

export async function createConversation(token: string): Promise<Conversation> {
  const response = await fetch(`${API_URL}/conversations`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: "Nuevo chat",
      model: "opencode",
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al crear conversación");
  }

  return data;
}

export async function sendChatMessage(
  token: string,
  conversationId: string,
  message: string,
): Promise<{
  userMessage: Message;
  assistantMessage: Message;
}> {
  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      conversationId,
      message,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al enviar mensaje");
  }

  return data;
}

export async function getMe(token: string): Promise<{ user: User }> {
  const response = await fetch(`${API_URL}/auth/me`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al obtener usuario");
  }

  return data;
}

export async function listConversations(token: string): Promise<{ conversations: Conversation[] }> {
  const response = await fetch(`${API_URL}/conversations`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al listar conversaciones");
  }

  return data;
}

export async function listMessages(
  token: string,
  conversationId: string,
): Promise<{ messages: Message[] }> {
  const response = await fetch(`${API_URL}/conversations/${conversationId}/messages`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al listar mensajes");
  }

  return data;
}

export async function renameConversation(
  token: string,
  conversationId: string,
  title: string,
): Promise<Conversation> {
  const response = await fetch(`${API_URL}/conversations/${conversationId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ title }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al renombrar conversación");
  }

  return data;
}

export async function removeConversation(
  token: string,
  conversationId: string,
): Promise<{ deleted: true }> {
  const response = await fetch(`${API_URL}/conversations/${conversationId}`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al borrar conversación");
  }

  return data;
}

export interface AdminCompany {
  id: string;
  name: string;
  business_name: string | null;
  commercial_name: string | null;
  slug: string;
  docs_path: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  two_factor_enabled?: boolean;
  conversation_count?: number;
  recent_conversations?: Array<{
    id: string;
    title: string | null;
    updated_at: string;
  }>;
  status: string;
  company_name: string;
  company_slug: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export async function listAdminCompanies(
  token: string,
): Promise<{ companies: AdminCompany[] }> {
  const response = await fetch(`${API_URL}/admin/companies`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al listar empresas");
  }

  return data;
}

export async function createAdminCompany(
  token: string,
  input: {
    name: string;
    business_name?: string;
    commercial_name?: string;
    slug?: string;
  },
): Promise<{ company: AdminCompany }> {
  const response = await fetch(`${API_URL}/admin/companies`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al crear empresa");
  }

  return data;
}

export async function deleteAdminCompany(
  token: string,
  companyId: string,
): Promise<{ company: AdminCompany; deleted: true }> {
  const response = await fetch(`${API_URL}/admin/companies/${companyId}`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al borrar empresa");
  }

  return data;
}

export async function listAdminUsers(
  token: string,
): Promise<{ users: AdminUser[] }> {
  const response = await fetch(`${API_URL}/admin/users`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al listar usuarios");
  }

  return data;
}

export async function createAdminUser(
  token: string,
  input: {
    name: string;
    email: string;
    password: string;
    companySlug: string;
    role: string;
  },
): Promise<{ user: User }> {
  const response = await fetch(`${API_URL}/admin/users`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al crear usuario");
  }

  return data;
}

export async function deleteAdminUser(
  token: string,
  userId: string,
): Promise<{ user: AdminUser; deleted: true }> {
  const response = await fetch(`${API_URL}/admin/users/${userId}`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al borrar usuario");
  }

  return data;
}

export async function activateAdminUser(
  token: string,
  userId: string,
): Promise<{ user: AdminUser; activated: true }> {
  const response = await fetch(`${API_URL}/admin/users/${userId}/activate`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al reactivar usuario");
  }

  return data;
}

export async function updateAdminCompany(
  token: string,
  companyId: string,
  input: {
    name: string;
    business_name?: string;
    commercial_name?: string;
    slug?: string;
  },
): Promise<{ company: AdminCompany }> {
  const response = await fetch(`${API_URL}/admin/companies/${companyId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al editar empresa");
  }

  return data;
}

export async function disableAdminCompany(
  token: string,
  companyId: string,
): Promise<{ company: AdminCompany; deactivated: true }> {
  const response = await fetch(`${API_URL}/admin/companies/${companyId}/disable`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al desactivar empresa");
  }

  return data;
}

export async function activateAdminCompany(
  token: string,
  companyId: string,
): Promise<{ company: AdminCompany; activated: true }> {
  const response = await fetch(`${API_URL}/admin/companies/${companyId}/activate`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al reactivar empresa");
  }

  return data;
}

export async function updateAdminUser(
  token: string,
  userId: string,
  input: {
    name: string;
    email: string;
    companySlug: string;
    role: string;
  },
): Promise<{ user: AdminUser }> {
  const response = await fetch(`${API_URL}/admin/users/${userId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al editar usuario");
  }

  return data;
}

export async function resetAdminUserPassword(
  token: string,
  userId: string,
  password: string,
): Promise<{ user: AdminUser; passwordReset: true }> {
  const response = await fetch(`${API_URL}/admin/users/${userId}/password`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify({ password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al restablecer contraseña");
  }

  return data;
}

export interface AdminAiSettings {
  id: string;
  company_id: string;
  company_name: string;
  company_slug: string;
  company_active: boolean;
  default_model: string;
  assistant_name: string;
  assistant_role: string;
  assistant_tone: string;
  assistant_rules: string;
  created_at: string;
  updated_at: string;
}

export async function listAdminAiSettings(
  token: string,
): Promise<{ settings: AdminAiSettings[] }> {
  const response = await fetch(`${API_URL}/admin/ai-settings`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al listar configuración IA");
  }

  return data;
}

export async function updateAdminAiSettings(
  token: string,
  companyId: string,
  input: {
    default_model: string;
    assistant_name: string;
    assistant_role: string;
    assistant_tone: string;
    assistant_rules: string;
  },
): Promise<{ settings: AdminAiSettings }> {
  const response = await fetch(`${API_URL}/admin/ai-settings/${companyId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al actualizar configuración IA");
  }

  return data;
}



export interface AdminDocument {
  name: string;
  relativePath: string;
  folder: string;
  extension: string;
  size: number;
  updated_at: string;
}

export async function listAdminDocuments(
  token: string,
  companySlug: string,
): Promise<{
  company: {
    id: string;
    name: string;
    slug: string;
    docs_path: string;
  };
  documents: AdminDocument[];
}> {
  const response = await fetch(`${API_URL}/admin/documents/${companySlug}`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al listar documentos");
  }

  return data;
}

export async function uploadAdminDocument(
  token: string,
  companySlug: string,
  file: File,
): Promise<{ document: AdminDocument }> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/admin/documents/${companySlug}/upload`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al subir documento");
  }

  return data;
}

export async function deleteAdminDocument(
  token: string,
  companySlug: string,
  relativePath: string,
): Promise<{ deleted: true; relativePath: string }> {
  const response = await fetch(`${API_URL}/admin/documents/${companySlug}`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ relativePath }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al eliminar documento");
  }

  return data;
}


export async function listAdminDeletedDocuments(
  token: string,
  companySlug: string,
): Promise<{
  company: {
    id: string;
    name: string;
    slug: string;
    docs_path: string;
  };
  documents: AdminDocument[];
}> {
  const response = await fetch(`${API_URL}/admin/documents/${companySlug}/tempos`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al listar documentos eliminados");
  }

  return data;
}

export async function restoreAdminDocument(
  token: string,
  companySlug: string,
  temposRelativePath: string,
): Promise<{
  restored: true;
  companySlug: string;
  restoredRelativePath: string;
  fromTemposRelativePath: string;
}> {
  const response = await fetch(`${API_URL}/admin/documents/${companySlug}/restore`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ temposRelativePath }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al restaurar documento");
  }

  return data;
}


export async function enableAdminUserTwoFactor(
  token: string,
  userId: string,
): Promise<{
  userId: string;
  email: string;
  two_factor_enabled: true;
  secret: string;
  otpauth_url: string;
  message: string;
}> {
  const response = await fetch(`${API_URL}/admin/users/${userId}/2fa/enable`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al activar 2FA");
  }

  return data;
}

export async function disableAdminUserTwoFactor(
  token: string,
  userId: string,
): Promise<{
  userId: string;
  two_factor_enabled: false;
}> {
  const response = await fetch(`${API_URL}/admin/users/${userId}/2fa/disable`, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Error al desactivar 2FA");
  }

  return data;
}


export async function listAdminConversationMessages(token: string, conversationId: string) {
  const response = await fetch(`${API_URL}/admin/conversations/${conversationId}/messages`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('No se pudo abrir la conversación del usuario');
  }

  return response.json() as Promise<{
    conversation: Conversation & {
      user_id?: string;
      company_id?: string;
      company_slug?: string;
      company_name?: string;
      user_name?: string;
      user_email?: string;
    };
    messages: Message[];
  }>;
}

export async function renameAdminConversation(
  token: string,
  conversationId: string,
  title: string,
) {
  const response = await fetch(`${API_URL}/admin/conversations/${conversationId}/title`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ title }),
  });

  if (!response.ok) {
    throw new Error("No se pudo renombrar la conversación");
  }

  return response.json() as Promise<Conversation>;
}


export type AdminMonitoringUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  company_name: string;
  company_slug: string;
  recent_conversations: Array<{
    id: string;
    title: string | null;
    updated_at: string;
    message_count: number;
  }>;
};

export type AdminMonitoringStats = {
  totals: {
    total_companies: number;
    active_companies: number;
    total_users: number;
    active_users: number;
    inactive_users: number;
    total_conversations: number;
    total_messages: number;
    user_messages: number;
    assistant_messages: number;
  };
  filter_companies: Array<{ id: string; name: string; slug: string }>;
  usage_by_company: Array<{
    id: string;
    name: string;
    slug: string;
    conversation_count: number;
    message_count: number;
    user_count: number;
  }>;
  top_users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    company_name: string;
    company_slug: string;
    conversation_count: number;
    message_count: number;
  }>;
  recent_conversations: Array<{
    id: string;
    title: string | null;
    updated_at: string;
    user_name: string;
    user_email: string;
    company_name: string;
    company_slug: string;
    message_count: number;
  }>;
  top_questions: Array<{
    question: string;
    count: number;
    last_asked_at: string;
    conversation_id: string;
    conversation_title: string | null;
    user_name: string;
    user_email: string;
    company_name: string;
    company_slug: string;
  }>;
};

export async function getAdminMonitoringStats(
  token: string,
  filters?: {
    companySlug?: string;
    period?: string;
  },
) {
  const params = new URLSearchParams();

  if (filters?.companySlug && filters.companySlug !== "all") {
    params.set("companySlug", filters.companySlug);
  }

  if (filters?.period && filters.period !== "all") {
    params.set("period", filters.period);
  }

  const query = params.toString();

  const response = await fetch(`${API_URL}/admin/monitoring${query ? `?${query}` : ""}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error("No se pudo cargar el monitoreo");
  }

  return response.json() as Promise<AdminMonitoringStats>;
}


export async function listAdminMonitoringUsers(
  token: string,
  filters?: { companySlug?: string },
) {
  const params = new URLSearchParams();

  if (filters?.companySlug && filters.companySlug !== "all") {
    params.set("companySlug", filters.companySlug);
  }

  const query = params.toString();

  const response = await fetch(`${API_URL}/admin/monitoring/users${query ? `?${query}` : ""}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "No se pudieron cargar usuarios de monitoreo");
  }

  return data as Promise<{ users: AdminMonitoringUser[] }>;
}
