const API_KEY = process.env.LLM_API_KEY
const API_URL = process.env.LLM_API_URL
const MODEL = process.env.LLM_MODEL

const configuredTimeout = Number(process.env.LLM_TIMEOUT_MS)

const TIMEOUT_MS =
  Number.isSafeInteger(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 20000

export class LLMError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

// 공통 LLM API 호출
export async function requestLLM(systemPrompt, input) {
  if (!API_KEY || !API_URL || !MODEL) {
    throw new LLMError('LLM_CONFIG_ERROR', 'LLM 환경변수가 설정되지 않았습니다.')
  }

  const controller = new AbortController()

  const timeout = setTimeout(() => {
    controller.abort()
  }, TIMEOUT_MS)

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: JSON.stringify(input),
          },
        ],
        temperature: 0,
        response_format: {
          type: 'json_object',
        },
      }),
      signal: controller.signal,
    })

    // API 호출 횟수 제한
    if (response.status === 429) {
      throw new LLMError('LLM_RATE_LIMIT', 'AI 요청이 많습니다.')
    }

    if (!response.ok) {
      throw new LLMError('LLM_REQUEST_FAILED', 'LLM 요청에 실패했습니다.')
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content

    if (typeof content !== 'string' || !content.trim()) {
      throw new LLMError('LLM_INVALID_RESPONSE', 'LLM 응답이 올바르지 않습니다.')
    }

    const result = JSON.parse(content)

    if (!result || typeof result !== 'object' || Array.isArray(result)) {
      throw new LLMError('LLM_INVALID_RESPONSE', 'LLM 응답 형식이 올바르지 않습니다.')
    }

    return result
  } catch (error) {
    if (controller.signal.aborted) {
      throw new LLMError('LLM_TIMEOUT', 'LLM 응답 시간이 초과되었습니다.')
    }

    if (error instanceof LLMError) {
      throw error
    }

    throw new LLMError('LLM_REQUEST_FAILED', 'LLM 요청을 처리하지 못했습니다.')
  } finally {
    clearTimeout(timeout)
  }
}
