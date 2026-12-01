
import {
  BookOpen,
  Code,
  Gamepad2,
  Headphones,
  Camera,
  Dumbbell,
  Palette,
  Pencil,
  Music,
  Languages,
  Leaf,
  Heart,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { HobbyIcon } from '../../types/hobby'

const iconComponents: Record<HobbyIcon, LucideIcon> = {
  'book-open': BookOpen,
  code: Code,
  'gamepad-2': Gamepad2,
  headphones: Headphones,
  camera: Camera,
  dumbbell: Dumbbell,
  palette: Palette,
  pencil: Pencil,
  music: Music,
  languages: Languages,
  leaf: Leaf,
  heart: Heart,
}

interface HobbyIconViewProps {
  icon: HobbyIcon
  size?: number
}

function HobbyIconView({ icon, size = 22 }: HobbyIconViewProps) {
  const IconComponent = iconComponents[icon]

  return <IconComponent size={size} strokeWidth={1.8} />
}

export default HobbyIconView
