import { Button } from "./ui/button"

export function SaveButton({ pending, saved, disabled }: { pending: boolean; saved: boolean; disabled?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" disabled={pending || disabled}>
        {pending ? "Saving" : "Save"}
      </Button>
      <span role="status" className="text-muted">
        {saved ? "Saved" : ""}
      </span>
    </div>
  )
}
