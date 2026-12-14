import express from 'express'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { requireSameOrigin } from './auth/same-origin.js'
import projectRouter from './routes/project.routes.js'
import topicReadRouter from './routes/topic-read.routes.js'
import opinionRouter from './routes/opinion.routes.js'
import candidateRouter from './routes/candidate.routes.js'
import voteRouter from './routes/vote.routes.js'
import demoRouter from './routes/demo.routes.js'

const app = express()
const port = process.env.PORT ?? 3000

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const frontendPath = join(__dirname, '../../sokdak-fe/dist')

// 공통 미들웨어
app.use('/api', requireSameOrigin)
app.use(express.json())

// API Router
app.use('/api/projects', projectRouter)
app.use('/api', topicReadRouter)
app.use('/api/topics', opinionRouter)
app.use('/api/topics', candidateRouter)
app.use('/api/topics', voteRouter)
app.use('/api/demo', demoRouter)

// 존재하지 않는 API 요청 처리
app.use('/api', (_req, res) => {
  return res.status(404).json({
    error: {
      code: 'API_NOT_FOUND',
      message: '존재하지 않는 API입니다.',
      retryable: false,
    },
  })
})

// React 빌드 파일 제공
app.use(express.static(frontendPath))

// React Router 새로고침 및 직접 URL 접근 처리
app.get('/{*splat}', (req, res, next) => {
  if (!req.accepts('html')) {
    return next()
  }

  return res.sendFile(join(frontendPath, 'index.html'))
})

// 공통 오류 처리
app.use((error, _req, res, next) => {
  if (res.headersSent) {
    return next(error)
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: '올바른 JSON 형식으로 요청해 주세요.',
        retryable: false,
      },
    })
  }

  if (error.status === 404) {
    return res.status(404).send('Not Found')
  }

  console.error('Server error:', error.name)

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: '서버 오류가 발생했습니다.',
      retryable: false,
    },
  })
})

// 서버 실행
app.listen(port, '0.0.0.0', () => {
  console.log(`Express listening on port ${port}`)
})
