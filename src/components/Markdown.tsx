import { marked } from 'marked'

// ponytail: no sanitizing; content comes from this repo or the user's own device.
export function Markdown({ text, className }: { text: string; className?: string }) {
  return <div className={`md ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: marked.parse(text, { async: false }) as string }} />
}
