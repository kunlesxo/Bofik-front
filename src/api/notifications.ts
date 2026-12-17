import api from './client'

export type NotificationCategory =
  | 'PRODUCTS'
  | 'STAFF'
  | 'LOCATIONS'
  | 'INVENTORY'
  | 'SECURITY'

export type NotificationSeverity = 'INFO' | 'IMPORTANT' | 'CRITICAL'

export interface AppNotification {
  id: string
  event_type: string
  category: NotificationCategory
  severity: NotificationSeverity
  title: string
  message: string
  actor_name: string
  object_type: string
  object_id: string
  metadata: Record<string, unknown>
  created_at: string
  read_at: string | null
  is_read: boolean
}

export interface NotificationList {
  count: number
  unread_count: number
  results: AppNotification[]
}

export interface NotificationQuery {
  unread?: boolean
  category?: NotificationCategory
  limit?: number
  offset?: number
}

export async function listNotifications(
  query: NotificationQuery = {},
): Promise<NotificationList> {
  const response = await api.get<NotificationList>('notifications/', {
    params: {
      unread: query.unread ? 'true' : undefined,
      category: query.category,
      limit: query.limit,
      offset: query.offset,
    },
  })

  return response.data
}

export async function getUnreadCount(): Promise<number> {
  const response = await api.get<{ unread_count: number }>(
    'notifications/unread-count/',
  )

  return response.data.unread_count
}

export async function markNotificationRead(
  id: string,
): Promise<AppNotification> {
  const response = await api.post<AppNotification>(
    `notifications/${id}/read/`,
  )

  return response.data
}

export async function markAllNotificationsRead(
  category?: NotificationCategory,
): Promise<number> {
  const response = await api.post<{ marked: number }>(
    'notifications/read-all/',
    undefined,
    { params: { category } },
  )

  return response.data.marked
}
