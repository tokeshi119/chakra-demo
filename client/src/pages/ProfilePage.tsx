import {
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Text,
} from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/authContext'
import { apiClient } from '../lib/apiClient'

/** レスポンス JSON の error を優先して取得 */
async function errorMessageFromResponse(response: Response, fallback: string): Promise<string> {
  try {
    const j = (await response.clone().json()) as { error?: string }
    if (typeof j.error === 'string' && j.error.length > 0) {
      return j.error
    }
  } catch {
    /* 本文なし */
  }
  return fallback
}

export function ProfilePage() {
  const { user, refreshMe, logout } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name)
      setLoginId(user.login_id)
    }
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      return
    }
    setErr(null)
    setOk(null)
    setLoading(true)
    try {
      const body: { name: string; login_id: string; password?: string } = {
        name: name.trim(),
        login_id: loginId.trim(),
      }
      if (password.length > 0) {
        body.password = password
      }
      const { data, error, response } = await apiClient.PUT('/api/users/me', { body })
      if (error || response.status !== 200 || !data) {
        const fallback = '保存に失敗しました'
        const msg = await errorMessageFromResponse(response, fallback)
        setErr(msg)
        return
      }
      setOk('保存しました')
      setPassword('')
      await refreshMe()
    } catch {
      setErr('通信に失敗しました。時間をおいて再度お試しください。')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (!user) {
    return null
  }

  return (
    <Box minH="100vh" bg="gray.50" py={8} px={4}>
      <Card maxW="lg" mx="auto" borderWidth="1px" borderColor="gray.200" boxShadow="sm">
        <CardHeader>
          <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
            <Heading size="md" color="gray.800">
              プロフィール
            </Heading>
            <Button as={RouterLink} to="/" variant="outline" size="sm">
              戻る
            </Button>
          </Flex>
        </CardHeader>
        <CardBody as="form" onSubmit={handleSubmit}>
          {err && (
            <Text color="red.500" fontSize="sm" mb={3}>
              {err}
            </Text>
          )}
          {ok && (
            <Text color="green.600" fontSize="sm" mb={3}>
              {ok}
            </Text>
          )}
          <FormControl mb={4}>
            <FormLabel>名前</FormLabel>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </FormControl>
          <FormControl mb={4}>
            <FormLabel>ログイン ID</FormLabel>
            <Input value={loginId} onChange={(e) => setLoginId(e.target.value)} required />
          </FormControl>
          <FormControl mb={4}>
            <FormLabel>パスワード</FormLabel>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="変更しない場合は空のまま"
              autoComplete="new-password"
            />
          </FormControl>
          <Flex gap={3} wrap="wrap">
            <Button type="submit" colorScheme="blue" isLoading={loading}>
              保存
            </Button>
            <Button type="button" variant="ghost" onClick={handleLogout}>
              ログアウト
            </Button>
          </Flex>
        </CardBody>
      </Card>
    </Box>
  )
}
