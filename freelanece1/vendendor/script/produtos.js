
"use strict"

// ELEMENTOS DO FORMULÁRIO
const formProduto = document.getElementById("formProduto")

const imagemProduto = document.getElementById("imagemProduto")
const tituloProduto = document.getElementById("tituloProduto")
const descricaoProduto = document.getElementById("descricaoProduto")
const precoProduto = document.getElementById("precoProduto")

const imagemComplemento = document.getElementById("imagemComplemento")
const nomeComplemento = document.getElementById("nomeComplemento")
const precoComplemento = document.getElementById("precoComplemento")

const adicionarComplemento = document.getElementById("adicionarComplemento")

const previewProduto = document.getElementById("previewProduto")
const previewComplemento = document.getElementById("previewComplemento")

const textoPreviewProduto = document.getElementById("textoPreviewProduto")
const textoPreviewComplemento = document.getElementById("textoPreviewComplemento")

const complementosAdicionados = document.getElementById("complementosAdicionados")
const listaProdutos = document.getElementById("listaProdutos")
const mensagemFormulario = document.getElementById("mensagemFormulario")

// CONFIGURAÇÃO DE DELIVERY
const ativarDelivery = document.getElementById("ativarDelivery")
const textoDelivery = document.getElementById("textoDelivery")

// CONEXÃO COM O SUPABASE
const supabase = window.supabaseClient

// ARMAZENAMENTO TEMPORÁRIO
let complementos = []

let fotoProduto = null
let fotoComplemento = null

let previewProdutoURL = ""
let previewComplementoURL = ""

// BUCKET DE IMAGENS
const BUCKET = "imagens-acai"


// VERIFICAR AUTENTICAÇÃO
async function verificarLogin() {

    const { data, error } = await supabase.auth.getSession()

    if (error || !data.session) {
        window.location.href = "index.html"
        return false
    }

    return true
}


// FORMATAR PREÇO
function formatarPreco(valor) {

    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    })

}


// MOSTRAR MENSAGEM
function mostrarMensagem(mensagem, erro = false) {

    mensagemFormulario.textContent = mensagem
    mensagemFormulario.style.color = erro ? "red" : "green"

}


// VALIDAR IMAGEM
function validarImagem(arquivo) {

    const tiposPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]

    if (!tiposPermitidos.includes(arquivo.type)) {
        throw new Error("Utilize uma imagem JPG, PNG ou WEBP.")
    }

    if (arquivo.size > 5 * 1024 * 1024) {
        throw new Error("A imagem deve ter no máximo 5 MB.")
    }

}


// ENVIAR IMAGEM PARA O STORAGE
async function enviarImagem(arquivo, pasta) {

    validarImagem(arquivo)

    const extensao = arquivo.name.split(".").pop().toLowerCase()

    const caminho = `${pasta}/${crypto.randomUUID()}.${extensao}`

    const { error } = await supabase.storage
        .from(BUCKET)
        .upload(caminho, arquivo, {
            contentType: arquivo.type,
            upsert: false
        })

    if (error) {
        throw error
    }

    const { data } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(caminho)

    return {
        caminho: caminho,
        url: data.publicUrl
    }

}


// REMOVER IMAGENS DO STORAGE
async function removerImagens(caminhos) {

    const caminhosValidos = caminhos.filter(Boolean)

    if (caminhosValidos.length === 0) {
        return
    }

    const { error } = await supabase.storage
        .from(BUCKET)
        .remove(caminhosValidos)

    if (error) {
        throw error
    }

}


// PRÉ-VISUALIZAÇÃO DO AÇAÍ
imagemProduto.addEventListener("change", function () {

    const arquivo = imagemProduto.files[0]

    if (!arquivo) {
        return
    }

    try {

        validarImagem(arquivo)

        fotoProduto = arquivo

        if (previewProdutoURL) {
            URL.revokeObjectURL(previewProdutoURL)
        }

        previewProdutoURL = URL.createObjectURL(arquivo)

        previewProduto.src = previewProdutoURL
        previewProduto.style.display = "block"

        textoPreviewProduto.style.display = "none"

    } catch (erro) {

        fotoProduto = null
        imagemProduto.value = ""

        mostrarMensagem(erro.message, true)

    }

})


// PRÉ-VISUALIZAÇÃO DO COMPLEMENTO
imagemComplemento.addEventListener("change", function () {

    const arquivo = imagemComplemento.files[0]

    if (!arquivo) {
        return
    }

    try {

        validarImagem(arquivo)

        fotoComplemento = arquivo

        if (previewComplementoURL) {
            URL.revokeObjectURL(previewComplementoURL)
        }

        previewComplementoURL = URL.createObjectURL(arquivo)

        previewComplemento.src = previewComplementoURL
        previewComplemento.style.display = "block"

        textoPreviewComplemento.style.display = "none"

    } catch (erro) {

        fotoComplemento = null
        imagemComplemento.value = ""

        mostrarMensagem(erro.message, true)

    }

})


// ADICIONAR COMPLEMENTO À LISTA TEMPORÁRIA
adicionarComplemento.addEventListener("click", function () {

    const nome = nomeComplemento.value.trim()
    const preco = Number(precoComplemento.value)

    if (
        !nome ||
        precoComplemento.value === "" ||
        !Number.isFinite(preco) ||
        preco < 0
    ) {

        alert("Informe o nome e um preço válido para o complemento.")
        return

    }

    if (!fotoComplemento) {

        alert("Selecione uma imagem para o complemento.")
        return

    }

    complementos.push({

        id: crypto.randomUUID(),
        nome: nome,
        preco: preco,
        arquivo: fotoComplemento,
        imagemPreview: previewComplementoURL

    })

    renderizarComplementos()

    // LIMPAR CAMPOS
    nomeComplemento.value = ""
    precoComplemento.value = ""
    imagemComplemento.value = ""

    fotoComplemento = null
    previewComplementoURL = ""

    previewComplemento.src = ""
    previewComplemento.style.display = "none"

    textoPreviewComplemento.style.display = "block"

})


// MOSTRAR COMPLEMENTOS ADICIONADOS
function renderizarComplementos() {

    complementosAdicionados.innerHTML = ""

    if (complementos.length === 0) {

        complementosAdicionados.innerHTML =
            '<p class="mensagemVazia">Nenhum complemento adicionado.</p>'

        return

    }

    complementos.forEach(function (complemento) {

        const item = document.createElement("article")
        item.classList.add("itemComplemento")

        const imagem = document.createElement("img")
        imagem.src = complemento.imagemPreview
        imagem.alt = complemento.nome

        const informacoes = document.createElement("div")
        informacoes.classList.add("infoComplemento")

        const nome = document.createElement("h5")
        nome.textContent = complemento.nome

        const preco = document.createElement("span")
        preco.textContent = formatarPreco(complemento.preco)

        const botaoRemover = document.createElement("button")
        botaoRemover.type = "button"
        botaoRemover.classList.add("removerComplemento")
        botaoRemover.textContent = "Remover"

        botaoRemover.addEventListener("click", function () {

            URL.revokeObjectURL(complemento.imagemPreview)

            complementos = complementos.filter(function (item) {
                return item.id !== complemento.id
            })

            renderizarComplementos()

        })

        informacoes.append(nome, preco)

        item.append(imagem, informacoes, botaoRemover)

        complementosAdicionados.appendChild(item)

    })

}


// LIMPAR FORMULÁRIO
function limparFormulario() {

    formProduto.reset()

    fotoProduto = null
    fotoComplemento = null

    complementos.forEach(function (complemento) {
        URL.revokeObjectURL(complemento.imagemPreview)
    })

    complementos = []

    if (previewProdutoURL) {
        URL.revokeObjectURL(previewProdutoURL)
    }

    if (previewComplementoURL) {
        URL.revokeObjectURL(previewComplementoURL)
    }

    previewProdutoURL = ""
    previewComplementoURL = ""

    previewProduto.src = ""
    previewProduto.style.display = "none"

    previewComplemento.src = ""
    previewComplemento.style.display = "none"

    textoPreviewProduto.style.display = "block"
    textoPreviewComplemento.style.display = "block"

    renderizarComplementos()

}


// CADASTRAR AÇAÍ
formProduto.addEventListener("submit", async function (event) {

    event.preventDefault()

    if (!fotoProduto) {

        mostrarMensagem("Selecione uma imagem para o açaí.", true)
        return

    }

    const nome = tituloProduto.value.trim()
    const descricao = descricaoProduto.value.trim()
    const preco = Number(precoProduto.value)

    if (
        !nome ||
        !descricao ||
        precoProduto.value === "" ||
        !Number.isFinite(preco) ||
        preco <= 0
    ) {

        mostrarMensagem("Confira os dados do produto.", true)
        return

    }

    const botaoEnviar = formProduto.querySelector(
        'button[type="submit"]'
    )

    const textoOriginal = botaoEnviar.textContent

    const caminhosEnviados = []

    let produtoCadastrado = null

    botaoEnviar.disabled = true
    botaoEnviar.textContent = "Cadastrando..."

    mostrarMensagem("Enviando produto...")

    try {

        // ENVIAR IMAGEM DO AÇAÍ
        const imagemEnviada = await enviarImagem(
            fotoProduto,
            "produtos"
        )

        caminhosEnviados.push(imagemEnviada.caminho)

        // ENVIAR IMAGENS DOS COMPLEMENTOS
        const complementosPreparados = []

        for (const complemento of complementos) {

            const imagem = await enviarImagem(
                complemento.arquivo,
                "complementos"
            )

            caminhosEnviados.push(imagem.caminho)

            complementosPreparados.push({

                produto_id: null,
                nome: complemento.nome,
                preco: complemento.preco,
                imagem_url: imagem.url,
                imagem_path: imagem.caminho

            })

        }

        // CADASTRAR PRODUTO NO BANCO
        const { data: produto, error: erroProduto } = await supabase
            .from("produtos")
            .insert({

                nome: nome,
                descricao: descricao,
                preco: preco,
                imagem_url: imagemEnviada.url,
                imagem_path: imagemEnviada.caminho,
                ativo: true

            })
            .select()
            .single()

        if (erroProduto) {
            throw erroProduto
        }

        produtoCadastrado = produto

        // CADASTRAR COMPLEMENTOS
        if (complementosPreparados.length > 0) {

            const dadosComplementos = complementosPreparados.map(
                function (complemento) {

                    return {
                        ...complemento,
                        produto_id: produto.id
                    }

                }
            )

            const { error: erroComplementos } = await supabase
                .from("complementos")
                .insert(dadosComplementos)

            if (erroComplementos) {
                throw erroComplementos
            }

        }

        limparFormulario()

        mostrarMensagem("Açaí cadastrado com sucesso!")

        await renderizarProdutos()

    } catch (erro) {

        console.error("Erro ao cadastrar:", erro)

        // DESFAZER CADASTRO PARCIAL
        if (produtoCadastrado) {

            await supabase
                .from("produtos")
                .delete()
                .eq("id", produtoCadastrado.id)

        }

        // REMOVER IMAGENS ENVIADAS
        try {

            await removerImagens(caminhosEnviados)

        } catch (erroImagem) {

            console.error("Erro ao remover imagens:", erroImagem)

        }

        mostrarMensagem(
            "Não foi possível cadastrar. Verifique sua conexão e tente novamente.",
            true
        )

    } finally {

        botaoEnviar.disabled = false
        botaoEnviar.textContent = textoOriginal

    }

})


// MOSTRAR PRODUTOS CADASTRADOS
async function renderizarProdutos() {

    listaProdutos.innerHTML = "<p>Carregando produtos...</p>"

    try {

        const { data: produtos, error } = await supabase
            .from("produtos")
            .select("id, nome, descricao, preco, imagem_url, imagem_path")
            .order("created_at", { ascending: false })

        if (error) {
            throw error
        }

        listaProdutos.innerHTML = ""

        if (!produtos || produtos.length === 0) {

            listaProdutos.innerHTML =
                '<p class="mensagemVazia">Nenhum produto cadastrado.</p>'

            return

        }

        produtos.forEach(function (produto) {

            const card = document.createElement("article")
            card.classList.add("cardProduto")

            const imagem = document.createElement("img")
            imagem.src = produto.imagem_url
            imagem.alt = produto.nome

            const informacoes = document.createElement("div")
            informacoes.classList.add("infoProduto")

            const titulo = document.createElement("h3")
            titulo.textContent = produto.nome

            const descricao = document.createElement("p")
            descricao.textContent = produto.descricao

            const preco = document.createElement("strong")
            preco.textContent = formatarPreco(produto.preco)

            const acoes = document.createElement("div")
            acoes.classList.add("acoesProduto")

            const link = document.createElement("a")
            link.classList.add("linkProduto")

            link.href =
                `../cliente/opcoes.html?id=${encodeURIComponent(produto.id)}`

            link.textContent = "Visualizar produto"

            const botaoExcluir = document.createElement("button")
            botaoExcluir.type = "button"
            botaoExcluir.classList.add("botaoExcluirProduto")
            botaoExcluir.textContent = "Apagar produto"

            // EXCLUIR PRODUTO
            botaoExcluir.addEventListener("click", async function () {

                const confirmar = confirm(
                    `Deseja realmente apagar "${produto.nome}"?`
                )

                if (!confirmar) {
                    return
                }

                botaoExcluir.disabled = true
                botaoExcluir.textContent = "Apagando..."

                try {

                    // BUSCAR IMAGENS DOS COMPLEMENTOS
                    const { data: adicionais, error: erroAdicionais } =
                        await supabase
                            .from("complementos")
                            .select("imagem_path")
                            .eq("produto_id", produto.id)

                    if (erroAdicionais) {
                        throw erroAdicionais
                    }

                    // EXCLUIR PRODUTO DO BANCO
                    const { error: erroExclusao } = await supabase
                        .from("produtos")
                        .delete()
                        .eq("id", produto.id)

                    if (erroExclusao) {
                        throw erroExclusao
                    }

                    // REMOVER IMAGENS DO STORAGE
                    const caminhos = [
                        produto.imagem_path,
                        ...(adicionais || []).map(function (item) {
                            return item.imagem_path
                        })
                    ]

                    try {

                        await removerImagens(caminhos)

                    } catch (erroImagem) {

                        console.error(
                            "Produto apagado, mas algumas imagens não foram removidas:",
                            erroImagem
                        )

                        alert(
                            "Produto apagado. Algumas imagens antigas podem permanecer no armazenamento."
                        )

                    }

                    await renderizarProdutos()

                } catch (erro) {

                    console.error("Erro ao excluir:", erro)

                    alert("Não foi possível apagar o produto.")

                    botaoExcluir.disabled = false
                    botaoExcluir.textContent = "Apagar produto"

                }

            })

            informacoes.append(titulo, descricao, preco)

            acoes.append(link, botaoExcluir)

            card.append(imagem, informacoes, acoes)

            listaProdutos.appendChild(card)

        })

    } catch (erro) {

        console.error("Erro ao carregar produtos:", erro)

        listaProdutos.innerHTML =
            '<p class="mensagemVazia">Erro ao carregar os produtos.</p>'

    }

}


// CONFIGURAÇÃO DE DELIVERY
async function carregarDelivery() {

    const { data, error } = await supabase
        .from("configuracoes_loja")
        .select("delivery_ativo")
        .eq("id", 1)
        .single()

    if (error) {
        throw error
    }

    ativarDelivery.checked = data.delivery_ativo

    atualizarTextoDelivery()

}


// ALTERAR DISPONIBILIDADE DO DELIVERY
ativarDelivery.addEventListener("change", async function () {

    const novoEstado = ativarDelivery.checked

    ativarDelivery.disabled = true

    try {

        const { error } = await supabase
            .from("configuracoes_loja")
            .update({
                delivery_ativo: novoEstado
            })
            .eq("id", 1)

        if (error) {
            throw error
        }

        atualizarTextoDelivery()

    } catch (erro) {

        console.error("Erro ao atualizar delivery:", erro)

        ativarDelivery.checked = !novoEstado

        alert("Não foi possível atualizar o delivery.")

        atualizarTextoDelivery()

    } finally {

        ativarDelivery.disabled = false

    }

})


// ATUALIZAR TEXTO DO DELIVERY
function atualizarTextoDelivery() {

    if (ativarDelivery.checked) {

        textoDelivery.textContent = "Delivery ativado"

    } else {

        textoDelivery.textContent = "Delivery desativado"

    }

}


// INICIAR PAINEL
async function iniciarPainel() {

    if (!supabase) {

        alert("A conexão com o Supabase não foi encontrada.")
        return

    }

    const autenticado = await verificarLogin()

    if (!autenticado) {
        return
    }

    renderizarComplementos()

    await renderizarProdutos()

    try {

        await carregarDelivery()

    } catch (erro) {

        console.error("Erro ao carregar configuração:", erro)

        alert("Não foi possível carregar a configuração de delivery.")

    }

}


iniciarPainel()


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
