const router = require('express').Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const prisma = require('../lib/prisma')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// 로그인 시도 횟수 제한 (메모리 기반, 재시작 시 초기화)
const loginAttempts = new Map()
const MAX_ATTEMPTS = 5
const BLOCK_DURATION = 15 * 60 * 1000 // 15분

function checkRateLimit(ip) {
  const now = Date.now()
  const data = loginAttempts.get(ip)

  if (data && now < data.blockedUntil) {
    const remaining = Math.ceil((data.blockedUntil - now) / 1000 / 60)
    return { blocked: true, remaining }
  }

  return { blocked: false }
}

function recordFailedAttempt(ip) {
  const now = Date.now()
  const data = loginAttempts.get(ip) || { count: 0, blockedUntil: 0 }
  data.count += 1

  if (data.count >= MAX_ATTEMPTS) {
    data.blockedUntil = now + BLOCK_DURATION
    data.count = 0
  }

  loginAttempts.set(ip, data)
}

function clearAttempts(ip) {
  loginAttempts.delete(ip)
}

router.post('/register', async (req, res) => {
  const { email, password, name, role } = req.body

  if (!email || !password || !name) {
    return res.status(400).json({ message: '모든 항목을 입력해주세요' })
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: '올바른 이메일 형식이 아닙니다' })
  }
  if (password.length < 8) {
    return res.status(400).json({ message: '비밀번호는 8자 이상이어야 합니다' })
  }
  if (role && !['USER', 'STORE'].includes(role)) {
    return res.status(400).json({ message: '올바르지 않은 역할입니다' })
  }

  try {
    const hashed = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
      data: { email, password: hashed, name, role: role || 'USER' }
    })
    res.json({ id: user.id, email: user.email, role: user.role })
  } catch {
    res.status(400).json({ message: '이미 사용중인 이메일입니다' })
  }
})

router.post('/login', async (req, res) => {
  const ip = req.ip

  const rateLimit = checkRateLimit(ip)
  if (rateLimit.blocked) {
    return res.status(429).json({ message: `너무 많은 시도입니다. ${rateLimit.remaining}분 후 다시 시도해주세요` })
  }

  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ message: '이메일과 비밀번호를 입력해주세요' })
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: '올바른 이메일 형식이 아닙니다' })
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    recordFailedAttempt(ip)
    return res.status(400).json({ message: '이메일 또는 비밀번호가 올바르지 않습니다' })
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    recordFailedAttempt(ip)
    return res.status(400).json({ message: '이메일 또는 비밀번호가 올바르지 않습니다' })
  }

  clearAttempts(ip)

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
  res.json({ token, role: user.role, name: user.name, email: user.email })
})

module.exports = router
