
"use strict"

const formulario = document.getElementById("formLogin")
const campoEmail = document.getElementById("email")
const campoSenha = document.getElementById("senha")
const mensagemErro = document.getElementById("mensagemErro")

formulario.addEventListener("submit", async function (event) {

    event.preventDefault()

    const email = campoEmail.value.trim()
    const senha = campoSenha.value

    mensagemErro.textContent = "Verificando acesso..."

    const botao = formulario.querySelector('button[type="submit"]')

    if (botao) {
        botao.disabled = true
    }

    try {

        const { data, error } = await window.supabaseClient.auth
            .signInWithPassword({
                email: email,
                password: senha
            })

        if (error) {
            throw error
        }

        window.location.href = "produtos.html"

    } catch (erro) {

        console.error("Erro no login:", erro)

        mensagemErro.textContent =
            "E-mail ou senha incorretos. Tente novamente."

        campoSenha.value = ""
        campoSenha.focus()

    } finally {

        if (botao) {
            botao.disabled = false
        }

    }

})
