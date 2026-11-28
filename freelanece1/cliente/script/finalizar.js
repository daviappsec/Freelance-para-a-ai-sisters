
"use strict";

// ======================================
// ELEMENTOS DO HTML
// ======================================

const nomeAcai = document.getElementById("nomeDoAcaiEscolhido");
const imagemAcai = document.getElementById("imagemDoAcaiEscolhido");
const quantidadeAcai = document.getElementById("quantidadeDoAcaiEscolhido");
const valorAcai = document.getElementById("valorDoAcaiEscolhido");

const listaAdicionais = document.getElementById("listaAdicionais");
const subtotalElemento = document.getElementById("subtotal");
const totalElemento = document.getElementById("valorTotal");

const pagamentoBtn = document.getElementById("dropdownBtn");
const pagamentoOptions = document.getElementById("dropdownOptions");

const entregaBtn = document.getElementById("entregaBtn");
const entregaOptions = document.getElementById("entregaOptions");

const dropdownEntrega = document.getElementById("dropdown-entrega");
const informacoesEntrega = document.getElementById("informacoesEntrega");
const enderecoObservacoes = document.getElementById("enderecoObservacoes");

const botaoEnviar = document.getElementById("button");


// ======================================
// CONFIGURAÇÕES
// ======================================

const CHAVE_PEDIDO = "pedido";
const CHAVE_CONFIGURACOES = "acaiSistersConfiguracoes";

const NUMERO_WHATSAPP = "557398525301";

let pedidoAtual = null;
let formaPagamento = "";
let modalidadeEntrega = "";


// ======================================
// FUNÇÕES AUXILIARES
// ======================================

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}


function lerLocalStorage(chave) {
    try {
        const valor = localStorage.getItem(chave);
        return valor ? JSON.parse(valor) : null;
    } catch (erro) {
        console.error(`Erro ao ler ${chave}:`, erro);
        return null;
    }
}


// ======================================
// RECUPERAR PEDIDO
// ======================================

function carregarPedido() {

    pedidoAtual = lerLocalStorage(CHAVE_PEDIDO);

    if (!pedidoAtual || !pedidoAtual.produto) {

        alert("Nenhum pedido foi encontrado. Escolha um produto novamente.");

        window.location.href = "./produtos.html";
        return false;
    }

    return true;
}


// ======================================
// MOSTRAR PRODUTO
// ======================================

function renderizarProduto() {

    const produto = pedidoAtual.produto;

    nomeAcai.textContent = produto.nome;

    imagemAcai.src = produto.imagem || "../assets/imagens/tigela.png";
    imagemAcai.alt = produto.nome;

    quantidadeAcai.textContent = `Quantidade: ${produto.quantidade || 1}`;

    valorAcai.textContent = `Valor: ${formatarMoeda(
        produto.precoBase * (produto.quantidade || 1)
    )}`;
}


// ======================================
// MOSTRAR ADICIONAIS
// ======================================

function renderizarAdicionais() {

    listaAdicionais.innerHTML = "";

    const adicionais = pedidoAtual.adicionais || [];

    if (adicionais.length === 0) {

        const mensagem = document.createElement("p");

        mensagem.textContent = "Nenhum adicional selecionado.";

        listaAdicionais.appendChild(mensagem);

        return;
    }

    adicionais.forEach(function(adicional) {

        const organizacao = document.createElement("div");
        organizacao.classList.add("organizacao");

        const alinhamento = document.createElement("div");
        alinhamento.classList.add("alinhamento");

        const texto = document.createElement("p");

        const quantidade = adicional.quantidade || 1;
        const subtotal = Number(adicional.preco) * quantidade;

        texto.textContent =
            `${adicional.nome} (${quantidade}x) - ${formatarMoeda(subtotal)}`;

        alinhamento.appendChild(texto);
        organizacao.appendChild(alinhamento);

        listaAdicionais.appendChild(organizacao);
    });
}


// ======================================
// CALCULAR E MOSTRAR VALORES
// ======================================

function renderizarValores() {

    const subtotalProduto =
        Number(pedidoAtual.produto.precoBase || 0) *
        Number(pedidoAtual.produto.quantidade || 1);

    const subtotalAdicionais = (pedidoAtual.adicionais || [])
        .reduce(function(total, adicional) {

            return total +
                (Number(adicional.preco) * Number(adicional.quantidade || 1));

        }, 0);

    const total = subtotalProduto + subtotalAdicionais;

    pedidoAtual.subtotalAdicionais = subtotalAdicionais;
    pedidoAtual.total = total;

    subtotalElemento.textContent = formatarMoeda(total);
    totalElemento.textContent = formatarMoeda(total);
}


// ======================================
// DROPDOWN DE PAGAMENTO
// ======================================

function iniciarDropdownPagamento() {

    const itens = pagamentoOptions.querySelectorAll(".option");

    pagamentoBtn.addEventListener("click", function() {

        pagamentoOptions.classList.toggle("active");

    });

    itens.forEach(function(item) {

        item.addEventListener("click", function() {

            formaPagamento = item.textContent.trim();

            pagamentoBtn.innerHTML =
                `${formaPagamento} <span>⌄</span>`;

            pagamentoOptions.classList.remove("active");

        });

    });
}


// ======================================
// CONFIGURAÇÃO DO DELIVERY
// ======================================

function verificarDelivery() {

    const configuracoes = lerLocalStorage(CHAVE_CONFIGURACOES);

    const deliveryAtivo = configuracoes?.deliveryAtivo === true;

    if (!deliveryAtivo) {

        // Esconde a escolha de modalidade.
        dropdownEntrega.hidden = true;

        // Define retirada como padrão.
        modalidadeEntrega = "Retirada no local";

        entregaBtn.innerHTML =
            `${modalidadeEntrega} <span>⌄</span>`;

        informacoesEntrega.hidden = true;

        return;
    }

    // Se o delivery estiver ativo, mostra as opções.
    dropdownEntrega.hidden = false;

}


// ======================================
// DROPDOWN DE ENTREGA
// ======================================

function iniciarDropdownEntrega() {

    const itens = entregaOptions.querySelectorAll(".option-entrega");

    entregaBtn.addEventListener("click", function() {

        if (dropdownEntrega.hidden) return;

        entregaOptions.classList.toggle("active");

    });

    itens.forEach(function(item) {

        item.addEventListener("click", function() {

            modalidadeEntrega = item.textContent.trim();

            entregaBtn.innerHTML =
                `${modalidadeEntrega} <span>⌄</span>`;

            entregaOptions.classList.remove("active");

            if (modalidadeEntrega === "Entrega em domicílio") {

                informacoesEntrega.hidden = false;

            } else {

                informacoesEntrega.hidden = true;
                enderecoObservacoes.value = "";

            }

        });

    });

}


// ======================================
// FECHAR DROPDOWNS AO CLICAR FORA
// ======================================

document.addEventListener("click", function(event) {

    if (!event.target.closest(".dropdown")) {
        pagamentoOptions.classList.remove("active");
    }

    if (!event.target.closest(".dropdown-entrega")) {
        entregaOptions.classList.remove("active");
    }

});


// ======================================
// MONTAR MENSAGEM DO WHATSAPP
// ======================================

function montarMensagem() {

    const produto = pedidoAtual.produto;
    const adicionais = pedidoAtual.adicionais || [];

    const quantidadeProduto = Number(produto.quantidade || 1);

    const subtotalProduto =
        Number(produto.precoBase || 0) * quantidadeProduto;

    const subtotalAdicionais = adicionais.reduce(function(total, adicional) {

        return total +
            (Number(adicional.preco) * Number(adicional.quantidade || 1));

    }, 0);

    const total = subtotalProduto + subtotalAdicionais;

    let mensagem = "";

    mensagem += "*NOVO PEDIDO - AÇAÍ SISTERS*\n\n";

    mensagem += "*PRODUTO*\n";
    mensagem += `${produto.nome}\n`;
    mensagem += `Quantidade: ${quantidadeProduto}\n`;
    mensagem += `Preço unitário: ${formatarMoeda(produto.precoBase)}\n`;
    mensagem += `Subtotal: ${formatarMoeda(subtotalProduto)}\n\n`;

    mensagem += "*ADICIONAIS*\n";

    if (adicionais.length === 0) {

        mensagem += "Nenhum adicional selecionado.\n";

    } else {

        adicionais.forEach(function(adicional) {

            const quantidade = Number(adicional.quantidade || 1);
            const subtotal = Number(adicional.preco) * quantidade;

            mensagem +=
                `- ${adicional.nome} (${quantidade}x): ${formatarMoeda(subtotal)}\n`;

        });

    }

    mensagem += "\n";

    mensagem += `*Subtotal dos adicionais:* ${formatarMoeda(subtotalAdicionais)}\n`;
    mensagem += `*Total do pedido:* ${formatarMoeda(total)}\n\n`;

    mensagem += "*PAGAMENTO*\n";
    mensagem += `${formaPagamento}\n\n`;

    mensagem += "*ENTREGA*\n";
    mensagem += `${modalidadeEntrega}\n`;

    if (modalidadeEntrega === "Entrega em domicílio") {

        mensagem += "\n*ENDEREÇO / OBSERVAÇÕES*\n";
        mensagem += enderecoObservacoes.value.trim() + "\n";

    }

    mensagem += "\nAguardo a confirmação do pedido.";

    return mensagem;
}


// ======================================
// ENVIAR PEDIDO PARA O WHATSAPP
// ======================================

function enviarPedido() {

    if (!formaPagamento) {

        alert("Escolha uma forma de pagamento.");
        return;
    }

    if (!modalidadeEntrega) {

        alert("Escolha uma modalidade de entrega.");
        return;
    }

    if (
        modalidadeEntrega === "Entrega em domicílio" &&
        !enderecoObservacoes.value.trim()
    ) {

        alert("Informe seu endereço para realizar a entrega.");
        enderecoObservacoes.focus();

        return;
    }

    const mensagem = montarMensagem();

    const url =
        `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

    // Atualiza os valores do pedido antes de sair da página.
    localStorage.setItem(CHAVE_PEDIDO, JSON.stringify(pedidoAtual));

    window.location.href = url;

}


// ======================================
// INICIAR FINALIZAÇÃO
// ======================================

function iniciarFinalizacao() {

    if (!carregarPedido()) return;

    renderizarProduto();
    renderizarAdicionais();
    renderizarValores();

    iniciarDropdownPagamento();

    verificarDelivery();
    iniciarDropdownEntrega();

    botaoEnviar.addEventListener("click", enviarPedido);

}


// ======================================
// EXECUTAR
// ======================================

iniciarFinalizacao();
