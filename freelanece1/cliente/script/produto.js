
"use strict"

// CONEXÃO COM O SUPABASE
const supabase = window.supabaseClient

// ELEMENTO ONDE OS PRODUTOS SERÃO MOSTRADOS
const listaProdutos = document.querySelector(".produtosAdcionados")

// FORMATAR PREÇO
function formatarPreco(valor) {

    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    })

}

// CARREGAR PRODUTOS DO SUPABASE
async function carregarProdutos() {

    if (!supabase) {
        console.error("Conexão com o Supabase não encontrada.")
        return
    }

    if (!listaProdutos) {
        console.error("Elemento .produtosAdcionados não encontrado.")
        return
    }

    listaProdutos.innerHTML = "<p>Carregando produtos...</p>"

    try {

        const { data: produtos, error } = await supabase
            .from("produtos")
            .select("id, nome, descricao, preco, imagem_url")
            .eq("ativo", true)
            .order("created_at", { ascending: false })

        if (error) {
            throw error
        }

        listaProdutos.innerHTML = ""

        if (!produtos || produtos.length === 0) {

            listaProdutos.innerHTML =
                '<p class="mensagemVazia">Nenhum produto disponível no momento.</p>'

            return

        }

        produtos.forEach(function (produto) {

            // CARD DO PRODUTO
            const card = document.createElement("article")
            card.classList.add("produtoAcai")

            // IMAGEM
            const imagem = document.createElement("img")
            imagem.src = produto.imagem_url
            imagem.alt = produto.nome
            imagem.loading = "lazy"

            imagem.onerror = function () {
                imagem.alt = "Imagem indisponível"
                console.error("Não foi possível carregar:", produto.imagem_url)
            }

            // INFORMAÇÕES
            const informacoes = document.createElement("div")

            const titulo = document.createElement("h3")
            titulo.classList.add("tituloDoAcai")
            titulo.textContent = produto.nome

            const descricao = document.createElement("p")
            descricao.classList.add("descricaoDoAcai")
            descricao.textContent = produto.descricao

            const preco = document.createElement("strong")
            preco.classList.add("valorDoacai")
            preco.textContent = formatarPreco(produto.preco)

            // BOTÃO ESCOLHER
            const botao = document.createElement("a")
            botao.classList.add("butaoEscolherProduto")
            botao.href = `opcoes.html?id=${encodeURIComponent(produto.id)}`
            botao.textContent = "Escolher produto"

            informacoes.append(titulo, descricao, preco)

            card.append(imagem, informacoes, botao)

            listaProdutos.appendChild(card)

        })

    } catch (erro) {

        console.error("Erro ao carregar produtos:", erro)

        listaProdutos.innerHTML =
            '<p class="mensagemVazia">Não foi possível carregar os produtos.</p>'

    }

}


// MENU
const menuBtn = document.getElementById("menuBtn")
const menu = document.getElementById("menu")

if (menuBtn && menu) {

    menuBtn.addEventListener("click", () => {

        menu.classList.toggle("ativo")

        const aberto = menu.classList.contains("ativo")

        menuBtn.setAttribute("aria-expanded", aberto)
        menuBtn.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu")

    })

}


// INICIAR
carregarProdutos()
