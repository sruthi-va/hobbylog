
export type HobbyIcon =
  | 'book-open'
  | 'code'
  | 'gamepad-2'
  | 'headphones'
  | 'camera'
  | 'dumbbell'
  | 'palette'
  | 'pencil'
  | 'music'
  | 'languages'
  | 'leaf'
  | 'heart'

export interface Hobby {
  id: string
  name: string
  description: string
  color: string
  icon: HobbyIcon
  createdAt: string
  archived: boolean
}

export type CreateHobbyInput = Omit<
  Hobby,
  'id' | 'createdAt' | 'archived'
>

export type UpdateHobbyInput = Partial<
  Pick<Hobby, 'name' | 'description' | 'color' | 'icon'>
>
