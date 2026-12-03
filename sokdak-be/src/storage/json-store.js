import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const collections = ['projects', 'participants', 'topics', 'opinions', 'publicOpinions', 'votes']
const defaultPath = fileURLToPath(new URL('../../data/sokdak.json', import.meta.url))

export function createJsonStore(filePath) {
  let pendingWrite = Promise.resolve()

  async function read() {
    let json

    try {
      json = await readFile(filePath, 'utf8')
    } catch (error) {
      if (error.code === 'ENOENT') {
        return Object.fromEntries(collections.map((name) => [name, []]))
      }

      throw error
    }

    const data = JSON.parse(json)

    if (data === null || collections.some((name) => !Array.isArray(data[name]))) {
      throw new Error('Invalid Sokdak data file')
    }

    return data
  }

  function update(change) {
    // 앞선 변경이 저장된 뒤에 최신 데이터를 읽는다.
    const operation = pendingWrite.then(async () => {
      const data = await read()
      const result = await change(data)
      const tempPath = `${filePath}.${randomUUID()}.tmp`

      await mkdir(dirname(filePath), { recursive: true })

      try {
        await writeFile(tempPath, JSON.stringify(data, null, 2) + '\n', {
          encoding: 'utf8',
          flag: 'wx',
          mode: 0o600,
        })
        await rename(tempPath, filePath)
      } catch (error) {
        await rm(tempPath, { force: true }).catch(() => {})
        throw error
      }

      return result
    })

    // 한 요청이 실패해도 뒤에 들어온 요청은 계속 처리한다.
    pendingWrite = operation.catch(() => {})
    return operation
  }

  return { read, update }
}

export const store = createJsonStore(process.env.DATA_FILE_PATH ?? defaultPath)
