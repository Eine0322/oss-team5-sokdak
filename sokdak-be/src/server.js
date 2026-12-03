import express from 'express'
import { requireSameOrigin } from './auth/same-origin.js'

const app = express()
const port = process.env.PORT ?? 3000

app.use('/api', requireSameOrigin)
app.use(express.json())

app.listen(port, () => {
  console.log(`Express listening on port ${port}`)
})
