'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BotaoEnviar, CampoTexto } from '@/components/ui'

export function FormularioLogin() {
  const router = useRouter()
  const parametros = useSearchParams()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, setPendente] = useState(false)

  async function entrar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setPendente(true)
    setErro(null)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })

    if (error) {
      setErro('E-mail ou senha não conferem.')
      setPendente(false)
      return
    }

    const destino = parametros.get('destino')
    router.replace(destino && destino.startsWith('/') ? destino : '/painel')
    router.refresh()
  }

  return (
    <form onSubmit={entrar} className="pilha">
      <CampoTexto
        name="email"
        label="E-mail"
        type="email"
        required
        autoComplete="email"
        placeholder="voce@email.com"
      />
      <CampoTexto
        name="senha"
        label="Senha"
        type="password"
        required
        autoComplete="current-password"
        placeholder="••••••••"
      />
      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}
      <BotaoEnviar pendente={pendente} textoPendente="Entrando…">
        Entrar
      </BotaoEnviar>
    </form>
  )
}

export function FormularioCadastro() {
  const router = useRouter()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [pendente, setPendente] = useState(false)

  async function cadastrar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setErro(null)
    setAviso(null)

    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }
    if (senha !== confirmacao) {
      setErro('As senhas não são iguais.')
      return
    }

    setPendente(true)
    const supabase = createClient()
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: { data: { nome: nome.trim() } },
    })

    if (error) {
      setErro(
        error.message.includes('already registered')
          ? 'Já existe uma conta com este e-mail.'
          : 'Não foi possível criar a conta. Tente de novo.',
      )
      setPendente(false)
      return
    }

    if (!data.session) {
      setAviso(
        'Conta criada. Enviamos um e-mail de confirmação — abra o link para conseguir entrar.',
      )
      setPendente(false)
      return
    }

    router.replace('/painel')
    router.refresh()
  }

  return (
    <form onSubmit={cadastrar} className="pilha">
      <CampoTexto
        name="nome"
        label="Como podemos te chamar"
        required
        autoComplete="name"
        placeholder="Seu nome"
      />
      <CampoTexto
        name="email"
        label="E-mail"
        type="email"
        required
        autoComplete="email"
        placeholder="voce@email.com"
      />
      <CampoTexto
        name="senha"
        label="Senha"
        type="password"
        required
        autoComplete="new-password"
        placeholder="mínimo 6 caracteres"
      />
      <CampoTexto
        name="confirmacao"
        label="Repita a senha"
        type="password"
        required
        autoComplete="new-password"
        placeholder="••••••••"
      />
      {erro ? <p className="aviso aviso-erro">{erro}</p> : null}
      {aviso ? <p className="aviso aviso-info">{aviso}</p> : null}
      <BotaoEnviar pendente={pendente} textoPendente="Criando conta…">
        Criar conta
      </BotaoEnviar>
    </form>
  )
}
