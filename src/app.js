require('dotenv').config()
const express = require('express')
const cors = require('cors')

const app = express()
app.use(cors())
app.use(express.json())

app.use('/api/auth', require('./routes/auth'))
app.use('/api/products', require('./routes/products'))
app.use('/api/orders', require('./routes/orders'))
app.use('/api/stores', require('./routes/stores'))

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`서버 실행중: http://localhost:${PORT}`))
