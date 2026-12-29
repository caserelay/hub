import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

// node-config 在首次导入时读取目录和 NODE_ENV。
process.env.NODE_CONFIG_DIR ??= fileURLToPath(
  new URL('./env/', import.meta.url),
)
const config: typeof import('config') = createRequire(import.meta.url)('config')

export default config

export function validName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(value) &&
    value.trim() === value
  )
}

export function listEnvironments() {
  return readdirSync(config.util.getEnv('NODE_CONFIG_DIR'), {
    withFileTypes: true,
  })
    .filter((file) => file.isFile() && file.name.endsWith('.json'))
    .map((file) => file.name.slice(0, -5))
    .filter(
      (name) =>
        validName(name) &&
        !/^(default|local(?:-.*)?|custom-environment-variables)$/.test(name),
    )
}

export function validateEnvironment(environment: string) {
  const environments = listEnvironments()
  if (!environments.includes(environment))
    throw new Error(
      `未配置环境「${environment}」，可选值为 ${environments.join('、')}`,
    )
}
