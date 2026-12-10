import { Documento } from './Documento'

export default function Privacidade() {
  return (
    <Documento titulo="Política de Privacidade (LGPD)">
      <h2>1. Quem trata seus dados</h2>
      <p>O controlador dos dados é [razão social, CNPJ]. Encarregado (DPO): [nome e e-mail].</p>
      <h2>2. Dados que coletamos</h2>
      <ul>
        <li><strong>Cadastro:</strong> nome, e-mail, data de nascimento, tipo de perfil, instituição de ensino (quando informada), estado e município.</li>
        <li><strong>Responsável legal:</strong> nome e e-mail, quando o titular tem menos de 12 anos.</li>
        <li><strong>Uso da plataforma:</strong> respostas, tempos de estudo, desempenho e registros de acesso (data e ação).</li>
        <li><strong>Preferências de acessibilidade:</strong> tamanho de texto, contraste, tema e animações. Não perguntamos sobre deficiência.</li>
      </ul>
      <h2>3. Para que usamos</h2>
      <ul>
        <li>Criar e proteger sua conta (execução de contrato e segurança).</li>
        <li>Personalizar recomendações de estudo e mostrar seu desempenho.</li>
        <li>Permitir que professores acompanhem as turmas das quais você participa.</li>
        <li>Cumprir obrigações legais.</li>
      </ul>
      <h2>4. Crianças e adolescentes</h2>
      <p>Tratamos dados de crianças e adolescentes sempre no seu melhor interesse (LGPD, art. 14). Para menores de 12 anos, exigimos o consentimento específico de um dos pais ou responsável. Não usamos esses dados para publicidade direcionada e não expomos desempenho individual publicamente.</p>
      <h2>5. Compartilhamento</h2>
      <p>Não vendemos dados. Compartilhamos apenas com operadores necessários ao serviço (hospedagem e banco de dados, envio de e-mails e, quando houver, processamento de pagamentos), sob contrato e com segurança adequada.</p>
      <h2>6. Segurança</h2>
      <p>Senhas são armazenadas apenas como hash. O acesso aos dados é controlado por perfil e por regras de segurança no banco de dados, e ações administrativas ficam registradas.</p>
      <h2>7. Seus direitos</h2>
      <p>Você pode pedir acesso, correção, portabilidade, anonimização ou exclusão dos seus dados e revogar consentimentos pelo e-mail [e-mail do encarregado]. Parte dos dados pode ser corrigida diretamente em “Meu Perfil”.</p>
      <h2>8. Retenção</h2>
      <p>Mantemos os dados enquanto a conta estiver ativa e, depois, pelo prazo exigido por lei.</p>
    </Documento>
  )
}
