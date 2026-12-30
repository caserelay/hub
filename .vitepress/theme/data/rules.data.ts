import { createContentLoader } from 'vitepress'
import { readRule } from '#@@/scripts/cases/rules.ts'

export declare const data: Record<string, { title: string; url: string }>

export default createContentLoader('rules/**/*.md', {
  includeSrc: true,
  transform(pages) {
    const rules: typeof data = {}
    for (const { url, src } of pages) {
      if (url === '/rules/' || url === '/rules/index.html') continue
      const folder = decodeURIComponent(url)
        .slice('/rules/'.length)
        .replace(/\.html$/, '')
        .replace(/\/$/, '/index')
      const { title } = readRule(src!, folder)
      rules[folder] = { title, url }
    }
    return rules
  },
})
