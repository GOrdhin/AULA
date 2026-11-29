'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { BotaoEnviar, CampoTexto } from '@/components/ui'

export function FormularioLogin() {
  const router = useRouter()
  const parametros = useSearchParams()
  const [erro, setErro] = useState<string | null>(null)
  const [pendente, setPendente] = useState(false)

  async function entrar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const email = String(dados.get('email') ?? '')
    const senha = String(dados.get('senha') ?? '')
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
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [pendente, setPendente] = useState(false)

  async function cadastrar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const nome = String(dados.get('nome') ?? '')
    const email = String(dados.get('email') ?? '')
    const senha = String(dados.get('senha') ?? '')
    const confirmacao = String(dados.get('confirmacao') ?? '')
    setErro(null)
    setAviso(null)

    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }
    if (!/[a-z]/.test(senha) || !/[A-Z]/.test(senha) || !/\d/.test(senha) || !/[^A-Za-z0-9]/.test(senha)) {
      setErro('A senha precisa ter letra minúscula, letra maiúscula, número e símbolo (ex.: !@#$).')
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
          : `Não foi possível criar a conta: ${error.message}`,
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
        dica="Use letra minúscula, maiúscula, número e símbolo."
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
