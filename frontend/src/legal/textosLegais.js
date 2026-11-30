// legal/textosLegais.js — etapa L1: ⚖ Termos de Uso e Política de Privacidade (LGPD — Lei 13.709/2018)
//   RASCUNHO redigido para o produto; NÃO substitui revisão de advogado antes de abrir para clientes pagantes.
//   Para trocar a marca ou os dados da empresa: só o objeto DADOS abaixo. Mudou o texto? Atualize VERSAO aqui
//   E a variável TERMOS_VERSAO no Render (backend/services/termos.js) — o admin de cada empresa aceita de novo.
export const VERSAO = "2026-12-01";

export const DADOS = {
  marca: "QuotaFlow",
  razao_social: "[RAZÃO SOCIAL — preencher]",
  cnpj: "[CNPJ — preencher]",
  cidade_uf: "[Cidade/UF — preencher]",
  email_privacidade: "[e-mail do encarregado — preencher]",
  foro: "[Comarca — preencher]",
  hospedagem: "[região dos servidores — preencher: ex. São Paulo/Brasil ou Estados Unidos]",
};

const D = DADOS;
// Cada documento: lista de seções { t: título, p: [parágrafos] }. "•" no começo do parágrafo vira item de lista.
export const TERMOS = [
  { t: "1. O que é este contrato", p: [
    `Estes Termos regulam o uso do ${D.marca}, plataforma online (software como serviço) de gestão empresarial — compras, manutenção, frota, estoque, inspeções, pessoas e treinamentos, qualidade, comercial, turismo e recursos de inteligência artificial — fornecida por ${D.razao_social}, CNPJ ${D.cnpj}, com sede em ${D.cidade_uf} ("nós").`,
    `Ao criar uma conta ou usar a plataforma, a empresa contratante ("Cliente") e cada pessoa que a acessa ("Usuário") concordam com estes Termos e com a Política de Privacidade. Quem aceita em nome de uma empresa declara ter poderes para isso.`,
  ] },
  { t: "2. Conta, acesso e responsabilidade do Cliente", p: [
    "• O Cliente cadastra os seus usuários, define os perfis de acesso e é responsável por quem usa a conta e pelo que é lançado nela.",
    "• Login e senha são pessoais. Avise-nos imediatamente de acesso indevido.",
    "• O Cliente garante que tem base legal para lançar dados pessoais de terceiros (funcionários, motoristas, passageiros, clientes, fornecedores) e que informou essas pessoas — ver a Política de Privacidade.",
    "• É proibido: usar a plataforma para fins ilícitos; tentar acessar dados de outras empresas; testar vulnerabilidades sem autorização escrita; copiar, revender ou fazer engenharia reversa do software; enviar vírus ou sobrecarregar o serviço.",
  ] },
  { t: "3. Planos, teste grátis e pagamento", p: [
    "• O período de teste é gratuito pelo prazo informado no cadastro. Ao fim, a conta fica somente leitura até a contratação de um plano.",
    "• Os planos, módulos, preços e condições promocionais são os informados na contratação e em ⭐ Meu plano.",
    "• Pagamento em atraso: a conta continua funcionando por 30 dias, com aviso; depois disso fica somente leitura até a regularização. Os dados não são apagados por atraso.",
    "• O Cliente pode cancelar a qualquer momento; o acesso segue até o fim do período já pago. Não há reembolso de período já iniciado, salvo previsão legal.",
  ] },
  { t: "4. Inteligência artificial e recomendações", p: [
    `O ${D.marca} traz análises, alertas, travas e recomendações baseadas em boas práticas de gestão e em inteligência artificial. Elas apoiam a decisão, mas não a substituem: a decisão final e a responsabilidade por ela são do Cliente. Leituras automáticas (por exemplo, de CNH ou de documentos) devem ser conferidas antes de salvar.`,
  ] },
  { t: "5. Disponibilidade, suporte e mudanças", p: [
    "• Trabalhamos para manter a plataforma disponível e segura, mas pode haver interrupções para manutenção, atualizações ou por falhas de terceiros (internet, hospedagem, e-mail).",
    "• Podemos melhorar, mudar ou retirar funcionalidades. Mudanças relevantes nestes Termos são avisadas na plataforma e exigem novo aceite.",
  ] },
  { t: "6. Propriedade intelectual e dados do Cliente", p: [
    `O software, a marca, os modelos, as metodologias e os conteúdos do ${D.marca} são nossos. Os dados lançados pelo Cliente são do Cliente: ele pode exportá-los enquanto a conta estiver ativa e pedir a exclusão (cláusula 8).`,
  ] },
  { t: "7. Limite de responsabilidade", p: [
    "Na máxima extensão permitida pela lei, não respondemos por lucros cessantes, perda de negócios ou danos indiretos, nem por decisões tomadas com base nas informações da plataforma. Nossa responsabilidade total fica limitada ao valor pago pelo Cliente nos 12 meses anteriores ao fato. Nada aqui afasta direitos que a lei garante ao consumidor quando aplicável.",
  ] },
  { t: "8. Suspensão, encerramento e exclusão", p: [
    "• Podemos suspender o acesso em caso de violação destes Termos, risco à segurança ou ordem legal.",
    "• O administrador do Cliente pode pedir a exclusão da conta em ⭐ Meu plano. Há 15 dias para desistir; depois os dados são apagados ou anonimizados, salvo o que a lei obriga a guardar (por exemplo, registros fiscais e de acesso).",
  ] },
  { t: "9. Lei e foro", p: [
    `Estes Termos seguem as leis do Brasil. Fica eleito o foro da comarca de ${D.foro} para resolver qualquer questão, salvo regra legal em contrário.`,
  ] },
];

export const PRIVACIDADE = [
  { t: "1. Quem somos e como falar conosco", p: [
    `${D.razao_social}, CNPJ ${D.cnpj}, ${D.cidade_uf}, responsável pelo ${D.marca}. Encarregado de proteção de dados (DPO): ${D.email_privacidade}.`,
  ] },
  { t: "2. Os dois papéis — quem decide sobre cada dado", p: [
    `• Dados que a empresa Cliente lança na plataforma (funcionários, motoristas, passageiros, clientes, fornecedores, equipamentos): a empresa Cliente é a CONTROLADORA — decide para que usa — e nós somos OPERADORES: tratamos esses dados só para prestar o serviço, conforme as instruções do Cliente. Pedidos dessas pessoas devem ir primeiro à empresa Cliente; nós ajudamos no que for preciso.`,
    "• Dados da própria conta (quem contrata e usa: nome, e-mail, telefone, empresa, CNPJ, cobrança, registros de acesso): aqui nós somos CONTROLADORES.",
  ] },
  { t: "3. Que dados tratamos", p: [
    "• Cadastro e acesso: nome, e-mail, telefone, perfil, IP, data e hora de acesso, aceite destes termos.",
    "• Empresa: razão social, CNPJ, endereço, logotipo, dados de cobrança.",
    "• Operação: cotações, pedidos, ordens de serviço, estoque, inspeções, fotos de campo (com local e horário), documentos e anexos.",
    "• Pessoas (lançados pelo Cliente): documentos (RG, CPF, CNH), foto, cargo, treinamentos e provas, entregas de EPI, férias e ausências, ocorrências, medidas disciplinares e multas.",
    "• Passageiros (módulo turismo): nome, documento, nascimento, telefone, contato de emergência, foto do crachá e — quando o Cliente pede — tipo sanguíneo, plano de saúde e necessidade de assistência.",
    "• Dados sensíveis (art. 11 da LGPD), como saúde e biometria facial em foto, só são tratados quando o Cliente os lança, para a finalidade dele (por exemplo, segurança em viagem ou saúde ocupacional), sob a base legal que o Cliente indicar.",
  ] },
  { t: "4. Para que usamos e com que base legal", p: [
    "• Prestar o serviço contratado e dar suporte — execução de contrato (art. 7º, V).",
    "• Cumprir obrigações legais e fiscais e guardar registros de acesso (Marco Civil da Internet, art. 15) — obrigação legal (art. 7º, II).",
    "• Segurança, prevenção a fraude e melhoria do produto (com dados agregados) — legítimo interesse (art. 7º, IX), sempre com avaliação de impacto ao titular.",
    "• E-mails do serviço (confirmações, avisos, cobrança). E-mails de marketing só com o seu consentimento, e você pode sair quando quiser.",
  ] },
  { t: "5. Inteligência artificial", p: [
    "Alguns recursos usam um provedor de inteligência artificial contratado por nós (por exemplo, leitura de CNH e análises). Enviamos só o necessário para cada tarefa, o contrato com o provedor proíbe usar esses dados para treinar modelos, e os resultados ficam só na conta do Cliente.",
  ] },
  { t: "6. Com quem compartilhamos", p: [
    "Não vendemos dados. Compartilhamos apenas com prestadores necessários para o serviço, sob contrato e dever de sigilo: hospedagem da aplicação e do banco de dados, armazenamento de arquivos, envio de e-mail, provedor de inteligência artificial e meios de pagamento; e com autoridades, quando a lei ou uma ordem judicial exigir.",
    `Os dados ficam hospedados em: ${D.hospedagem}. Se algum prestador estiver fora do Brasil, a transferência internacional segue o art. 33 da LGPD (cláusulas contratuais e garantias de proteção equivalentes).`,
  ] },
  { t: "7. Segurança", p: [
    "• Cada empresa só enxerga os próprios dados (isolamento por empresa testado a cada versão).",
    "• Conexão criptografada (HTTPS), senhas guardadas de forma irreversível, perfis de acesso e registro de quem fez cada ação nos processos críticos.",
    "• Links públicos (cadastro de passageiro, motorista, prova, convite) usam códigos longos e únicos, expiram e não mostram valores.",
    "• Em caso de incidente com risco relevante, avisamos o Cliente e a ANPD nos prazos da lei.",
  ] },
  { t: "8. Por quanto tempo guardamos", p: [
    "Enquanto a conta estiver ativa. Pedida a exclusão, apagamos ou anonimizamos em até 30 dias depois do prazo de desistência, exceto o que a lei manda guardar (registros de acesso por 6 meses; documentos fiscais e trabalhistas pelos prazos legais) e cópias de segurança, que expiram no ciclo normal.",
  ] },
  { t: "9. Seus direitos (art. 18 da LGPD)", p: [
    "Confirmar se tratamos seus dados, acessá-los, corrigi-los, pedir anonimização, bloqueio ou eliminação do que for desnecessário, portabilidade, informação sobre compartilhamentos, revogar consentimento e reclamar à ANPD.",
    `Como pedir: se você é funcionário, motorista ou passageiro de uma empresa Cliente, fale primeiro com essa empresa (ela decide sobre os seus dados). Nos demais casos, ou se não tiver resposta, escreva para ${D.email_privacidade}. Respondemos em até 15 dias.`,
  ] },
  { t: "10. Cookies e armazenamento no aparelho", p: [
    "Usamos só o armazenamento necessário para o login e para preferências (como a barra do celular e avisos já vistos). Não usamos cookies de publicidade.",
  ] },
  { t: "11. Mudanças nesta política", p: [
    "Avisamos na plataforma quando houver mudança relevante; o administrador da empresa aceita a nova versão no próximo acesso.",
  ] },
];
