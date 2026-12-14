import { Router } from 'express'

import { normalizeOpinion } from '../services/normalization.service.js'

const demoRouter = Router()
const MAX_LENGTH = 1000

// 데모용 말투 교정 (DB 저장 없음)
// POST /api/demo/normalize
demoRouter.post('/normalize', async (req, res) => {
  const { title = '', description = '', originalText } = req.body ?? {}

  const text = typeof originalText === 'string' ? originalText.trim() : ''

  if (
    typeof title !== 'string' ||
    typeof description !== 'string' ||
    !text ||
    text.length > MAX_LENGTH
  ) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: '의견을 1~1000자로 입력해 주세요.',
        retryable: false,
      },
    })
  }

  try {
    const normalizedText = await normalizeOpinion({ title, description }, text)

    return res.status(200).json({ normalizedText })
  } catch (error) {
    console.error('Demo normalize failed:', error.code ?? error.name)

    const status =
      error.code === 'LLM_RATE_LIMIT' ? 429 : error.code === 'LLM_TIMEOUT' ? 504 : 502

    return res.status(status).json({
      error: {
        code: error.code ?? 'LLM_REQUEST_FAILED',
        message: 'AI 교정에 실패했어요.',
        retryable: true,
      },
    })
  }
})

export default demoRouter
