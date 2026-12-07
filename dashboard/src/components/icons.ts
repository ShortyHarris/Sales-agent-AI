// The app's icons (Phosphor), exported under the names the screens use. Swap an icon here, once.
import { ArrowCounterClockwiseIcon, ArrowDownIcon, ArrowLeftIcon, ArrowUpIcon, CaretDownIcon, CaretRightIcon, CaretUpDownIcon, CheckIcon, CircleIcon, DotsThreeIcon, ListIcon, PlusIcon, XIcon, type Icon, type IconProps } from "@phosphor-icons/react"
import { createElement, forwardRef } from "react"

// Icons are drawn duotone (set once in main.tsx). Small control glyphs stay as plain lines: the tint muddies them.
const plain = (Glyph: Icon): Icon => forwardRef<SVGSVGElement, IconProps>((props, ref) => createElement(Glyph, { ...props, ref, weight: "regular" }))
export const Check = plain(CheckIcon)
export const ChevronDown = plain(CaretDownIcon)
export const ChevronRight = plain(CaretRightIcon)
export const ChevronsUpDown = plain(CaretUpDownIcon)
export const Circle = plain(CircleIcon)
export const Menu = plain(ListIcon)
export const MoreHorizontal = plain(DotsThreeIcon)
export const ArrowLeft = plain(ArrowLeftIcon)
export const ArrowUp = plain(ArrowUpIcon)
export const ArrowDown = plain(ArrowDownIcon)
export const RotateCcw = plain(ArrowCounterClockwiseIcon)
export const Plus = plain(PlusIcon)
export const X = plain(XIcon)

export {
  WarningCircleIcon as AlertCircle,
  WarningIcon as AlertTriangle,
  ArchiveIcon as Archive,
  BookOpenIcon as BookOpen,
  CheckCircleIcon as CheckCircle2,
  CircleDashedIcon as CircleDashed,
  RadioButtonIcon as CircleDot,
  CopyIcon as Copy,
  FileTextIcon as FileText,
  FileArrowUpIcon as FileUp,
  FlaskIcon as FlaskConical,
  GlobeIcon as Globe,
  ImageIcon,
  TrayIcon as Inbox,
  SquaresFourIcon as LayoutDashboard,
  LightbulbIcon as Lightbulb,
  ListChecksIcon as ListChecks,
  SignOutIcon as LogOut,
  EnvelopeSimpleIcon as Mail,
  ChatCircleIcon as MessageCircle,
  ChatIcon as MessageSquare,
  ChatsIcon as MessageSquareQuote,
  ChatTextIcon as MessageSquareText,
  TreeStructureIcon as Network,
  PackageIcon as Package,
  SidebarSimpleIcon as PanelRight,
  PencilSimpleIcon as Pencil,
  PhoneIcon as Phone,
  MagnifyingGlassIcon as Search,
  PaperPlaneTiltIcon as Send,
  GearSixIcon as Settings,
  SparkleIcon as Sparkles,
  TableIcon as Table2,
  TrashIcon as Trash2,
  TextTIcon as Type,
  UploadSimpleIcon as Upload,
  UserPlusIcon as UserPlus,
} from "@phosphor-icons/react"
export type { Icon as LucideIcon } from "@phosphor-icons/react"
