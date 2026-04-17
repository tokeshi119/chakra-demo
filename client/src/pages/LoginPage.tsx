import {
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Spinner,
  Text,
} from '@chakra-ui/react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/authContext'

export function LoginPage() {
  const { login, token, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (authLoading) {
    return (
      <Box minH="100vh" bg="gray.50" display="flex" alignItems="center" justifyContent="center">
        <Spinner color="blue.500" />
      </Box>
    )
  }

  if (token) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    setSubmitting(true)
    try {
      await login(loginId, password)
      navigate('/', { replace: true })
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'ログインに失敗しました')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box minH="100vh" bg="gray.50" display="flex" alignItems="center" justifyContent="center" px={4}>
      <Card maxW="md" w="100%" boxShadow="sm" borderWidth="1px" borderColor="gray.200">
        <CardHeader>
          <Heading size="md" color="gray.800">
            ログイン
          </Heading>
          <Text fontSize="sm" color="gray.600" mt={1}>
            会議室予約システム
          </Text>
        </CardHeader>
        <CardBody as="form" onSubmit={handleSubmit}>
          {err && (
            <Text color="red.500" fontSize="sm" mb={3}>
              {err}
            </Text>
          )}
          <FormControl mb={4}>
            <FormLabel>ログイン ID</FormLabel>
            <Input
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              autoComplete="username"
              required
            />
          </FormControl>
          <FormControl mb={4}>
            <FormLabel>パスワード</FormLabel>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </FormControl>
          <Button type="submit" colorScheme="blue" width="100%" isLoading={submitting}>
            ログイン
          </Button>
        </CardBody>
      </Card>
    </Box>
  )
}
