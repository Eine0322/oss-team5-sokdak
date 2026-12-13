import express from 'express'

import { requireSameOrigin } from './auth/same-origin.js'
import projectRouter from './routes/project.routes.js'

const app = express()
const port = process.env.PORT ?? 3000

app.use('/api', requireSameOrigin)
app.use(express.json())

app.use('/api/projects', projectRouter)

app.listen(port, '0.0.0.0', () => {
  console.log(`Express listening on port ${port}`)
})
