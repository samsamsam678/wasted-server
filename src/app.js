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
app.use('/api/favorites', require('./routes/favorites'))
app.use('/api/upload', require('./routes/upload'))
app.use('/api/reviews', require('./routes/reviews'))
app.use('/uploads', require('express').static(require('path').join(__dirname, '../uploads')))

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log(`서버 실행중: http://localhost:${PORT}`))
