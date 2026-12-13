import express from 'express'

import { requireSameOrigin } from './auth/same-origin.js'
import projectRouter from './routes/project.routes.js'
import topicReadRouter from './routes/topic-read.routes.js'
import opinionRouter from './routes/opinion.routes.js'
import candidateRouter from './routes/candidate.routes.js'
import voteRouter from './routes/vote.routes.js'

const app = express()
const port = process.env.PORT ?? 3000

app.use('/api', requireSameOrigin)
app.use(express.json())

app.use('/api/projects', projectRouter)
app.use('/api', topicReadRouter)
app.use('/api/topics', opinionRouter)
app.use('/api/topics', candidateRouter)
app.use('/api/topics', voteRouter)

app.listen(port, '0.0.0.0', () => {
  console.log(`Express listening on port ${port}`)
})
