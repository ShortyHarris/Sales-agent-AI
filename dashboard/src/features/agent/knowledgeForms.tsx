import { useState } from "react"
import { Field, Note } from "@/components/FormBits"
import { Input, Textarea } from "@/components/ui/input"
import { isHttpUrl } from "@/lib/format"
import { KnowledgeForm } from "./KnowledgeForm"

type FormProps = { onAdded: () => void | Promise<void> }

const textNotSaved = <Note>Only the title is saved to your account for now. The text stays in this browser until indexing is connected.</Note>

export function UrlForm({ onAdded }: FormProps) {
  const [url, setUrl] = useState("")
  const [title, setTitle] = useState("")
  return (
    <KnowledgeForm
      onAdded={onAdded}
      build={() => {
        const value = url.trim()
        if (!isHttpUrl(value)) return "Enter a link that starts with http:// or https://"
        const { hostname, pathname } = new URL(value)
        return { title: title.trim() || hostname + (pathname === "/" ? "" : pathname), sourceUrl: value, content: null }
      }}
    >
      <Field label="Page link">{(id) => <Input id={id} type="url" required value={url} onChange={(e) => setUrl(e.target.value)} />}</Field>
      <Field label="Title (optional)">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
    </KnowledgeForm>
  )
}

export function TextForm({ onAdded }: FormProps) {
  const [title, setTitle] = useState("")
  const [text, setText] = useState("")
  return (
    <KnowledgeForm
      onAdded={onAdded}
      build={() => (title.trim() && text.trim() ? { title: title.trim(), sourceUrl: null, content: text.trim() } : "Enter a title and some text.")}
    >
      <Field label="Title">{(id) => <Input id={id} required value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <Field label="Text">{(id) => <Textarea id={id} required rows={8} value={text} onChange={(e) => setText(e.target.value)} />}</Field>
      {textNotSaved}
    </KnowledgeForm>
  )
}

export function QaForm({ onAdded, initialQuestion = "" }: FormProps & { initialQuestion?: string }) {
  const [question, setQuestion] = useState(initialQuestion)
  const [answer, setAnswer] = useState("")
  return (
    <KnowledgeForm
      onAdded={onAdded}
      build={() =>
        question.trim() && answer.trim()
          ? { title: question.trim(), sourceUrl: null, content: `Q: ${question.trim()}\nA: ${answer.trim()}` }
          : "Enter a question and an answer."
      }
    >
      <Field label="Question">{(id) => <Input id={id} required value={question} onChange={(e) => setQuestion(e.target.value)} />}</Field>
      <Field label="Answer">{(id) => <Textarea id={id} required rows={6} value={answer} onChange={(e) => setAnswer(e.target.value)} />}</Field>
      {textNotSaved}
    </KnowledgeForm>
  )
}
