-- =========================================================
-- GTA VI Explorer — script do banco de dados (MySQL 8+)
-- Cria o banco, as tabelas e alguns registros de exemplo.
-- Como usar:  mysql -u root -p < banco.sql
-- =========================================================

-- Garante que os acentos sejam lidos corretamente em qualquer sistema
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS gtavi_explorer;
CREATE DATABASE gtavi_explorer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gtavi_explorer;

-- ---------------------------------------------------------
-- Tabela de usuários (senha guardada com hash bcrypt)
-- ---------------------------------------------------------
CREATE TABLE usuarios (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  criado_em  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- Tabela do recurso principal: itens do catálogo
-- usuario_id aponta para quem cadastrou o item (chave estrangeira)
-- ---------------------------------------------------------
CREATE TABLE itens (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  titulo        VARCHAR(100) NOT NULL,
  categoria     ENUM('Personagens', 'Locais', 'Veículos', 'Vestuário') NOT NULL,
  resumo        VARCHAR(255) NOT NULL,
  descricao     TEXT,
  imagem        VARCHAR(255),
  usuario_id    INT NOT NULL,
  criado_em     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_itens_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- Usuários de exemplo
--   admin@gtavi.com     / vicecity123
--   visitante@gtavi.com / leonida123
-- ---------------------------------------------------------
INSERT INTO usuarios (nome, email, senha_hash) VALUES
  ('Letícia Chambó', 'admin@gtavi.com', '$2b$10$TKhnfdpyQgeCJlWgfLm9UOCa61N9NdBDyB6snxi7CaGTDlhnBiP.G'),
  ('Visitante de Leonida', 'visitante@gtavi.com', '$2b$10$vdT83jEX/sEMS9ohj0PcXe5.ZfLSK13UQivunZ/qHn0fxaOY76WQe');

-- ---------------------------------------------------------
-- Itens de exemplo (cadastrados pelo usuário 1)
-- ---------------------------------------------------------
INSERT INTO itens (titulo, categoria, resumo, descricao, imagem, usuario_id) VALUES
  ('Lucia Caminos', 'Personagens',
   'Protagonista de GTA VI. Aprendeu a lutar ainda criança e saiu da Penitenciária de Leonida decidida a mudar de vida.',
   'Lucia Caminos é uma das duas protagonistas de GTA VI e a primeira mulher protagonista da série na era moderna. Segundo a Rockstar, o pai de Lucia a ensinou a lutar assim que ela aprendeu a andar, e desde então a vida sempre veio para cima dela.
Lutar pela família a levou à Penitenciária de Leonida. Ao sair, ela está determinada a não cometer os mesmos erros — e encontra em Jason Duval um parceiro para buscar uma vida melhor, ainda que pelo caminho do crime.',
   'img/personagens/lucia-caminos.jpg', 1),
  ('Jason Duval', 'Personagens',
   'Protagonista de GTA VI. Ex-militar que cresceu entre golpistas e hoje trabalha para traficantes nas Leonida Keys.',
   'Jason Duval é o segundo protagonista de GTA VI. Ele quer uma vida fácil, mas as coisas só ficam mais difíceis. Cresceu cercado de golpistas e bandidos e tentou deixar a adolescência problemática para trás servindo no Exército.
Depois disso, foi parar nas Leonida Keys fazendo o que sabe melhor: trabalhando para traficantes locais. Conhecer Lucia pode ser a melhor ou a pior coisa que já aconteceu com ele.',
   'img/personagens/jason-duval.jpg', 1),
  ('Cal Hampton', 'Personagens',
   'Amigo e parceiro de Jason. Prefere ficar em casa, desconfia de tudo e adora uma teoria da conspiração.',
   'Cal Hampton é amigo próximo de Jason Duval e participa de alguns de seus trabalhos. Ele se sente mais à vontade em casa, longe da confusão, acompanhando o rádio e a internet.
Desconfiado por natureza, Cal acredita que está sempre sendo vigiado e tem uma teoria para quase tudo, o que rende boa parte do humor ligado ao personagem.',
   'img/personagens/cal-hampton.jpg', 1),
  ('Boobie Ike', 'Personagens',
   'Lenda local de Vice City que transformou o dinheiro das ruas em negócios: imóveis, casa noturna e gravadora.',
   'Boobie Ike é uma figura conhecida de Vice City. Ele conseguiu transformar o que ganhou nas ruas em um pequeno império de negócios, que inclui imóveis, uma casa noturna e o estúdio Only Raw Records.
Boobie é carismático e prático: para ele, tudo é uma questão de negócio. É um contato importante para quem quer crescer em Vice City.',
   'img/personagens/boobie-ike.jpg', 1),
  ('Dre''Quan Priest', 'Personagens',
   'Empresário musical e sócio de Boobie Ike na Only Raw Records. Quer levar o Real Dimez ao topo.',
   'Dre''Quan Priest sempre quis ser um grande nome da música. Ele comanda a gravadora Only Raw Records ao lado de Boobie Ike e aposta suas fichas na dupla de rap Real Dimez.
Ambicioso, Dre''Quan equilibra o mundo das festas e da música com negócios menos legítimos de Vice City.',
   'img/personagens/drequan-priest.jpg', 1),
  ('Real Dimez', 'Personagens',
   'Dupla de rap formada por Bae-Luxe e Roxy, amigas de longa data que buscam a fama em Vice City.',
   'Real Dimez é a dupla de rap formada por Bae-Luxe e Roxy. Amigas desde a escola, elas ganharam destaque com um sucesso que viralizou e agora tentam transformar essa fama em uma carreira de verdade.
A dupla é contratada pela Only Raw Records, de Boobie Ike e Dre''Quan Priest, e representa o lado da música e das redes sociais em Vice City.',
   'img/personagens/real-dimez.jpg', 1),
  ('Raul Bautista', 'Personagens',
   'Assaltante de bancos experiente e confiante, sempre à procura de novos talentos para golpes maiores.',
   'Raul Bautista é um assaltante de bancos veterano. Confiante e carismático, ele sabe que o sucesso de um grande golpe depende das pessoas certas.
Por isso está sempre à procura de novos talentos dispostos a correr riscos cada vez maiores — o que pode cruzar seu caminho com o de Lucia e Jason.',
   'img/personagens/raul-bautista.jpg', 1),
  ('Brian Heder', 'Personagens',
   'Contrabandista das antigas nas Leonida Keys. Jason trabalha para ele e mora em uma de suas propriedades.',
   'Brian Heder é um traficante e contrabandista veterano que atua nas Leonida Keys desde os velhos tempos. Ele conhece cada ilha e cada rota de barco da região.
Jason Duval trabalha para Brian e mora em uma de suas propriedades, pagando o aluguel com serviços. A relação entre os dois é o ponto de partida da vida de Jason no crime em Leonida.',
   'img/personagens/brian-heder.jpg', 1),
  ('Vice City', 'Locais',
   'A maior cidade do estado de Leonida, inspirada em Miami, cheia de praias, festas, neon e excessos.',
   'Vice City é a principal cidade de GTA VI e fica no estado fictício de Leonida. Inspirada em Miami, ela mistura praias, arranha-céus, vida noturna intensa e muito neon.
A cidade já tinha aparecido em GTA: Vice City (2002) e em GTA: Vice City Stories (2006), que se passavam nos anos 1980. Em GTA VI ela retorna em uma versão atual e muito mais detalhada.',
   'img/locais/vice-city.jpg', 1),
  ('Leonida Keys', 'Locais',
   'Arquipélago de ilhas tropicais ligado por pontes, com águas cristalinas, barcos e contrabando.',
   'As Leonida Keys formam um arquipélago de ilhas ao sul de Vice City, ligadas por longas pontes sobre o mar. O clima é de paraíso tropical, com marinas, barcos e hidroaviões.
Por trás da paisagem, as Keys são rota de contrabando — é ali que Jason Duval vive e trabalha para Brian Heder.',
   'img/locais/leonida-keys.jpg', 1),
  ('Grassrivers', 'Locais',
   'Enorme região de pântanos, com jacarés, aerobarcos e comunidades isoladas.',
   'Grassrivers é uma vasta área de pântanos e rios rasos no interior de Leonida. É o território dos jacarés, dos aerobarcos e de comunidades que vivem longe da agitação de Vice City.
A região oferece um cenário selvagem e perigoso, ideal para perseguições, caça e atividades fora da lei.',
   'img/locais/grassrivers.jpg', 1),
  ('Port Gellhorn', 'Locais',
   'Cidade portuária decadente, com motéis de beira de estrada e um passado melhor que o presente.',
   'Port Gellhorn é uma cidade litorânea esquecida, que já viveu dias melhores. Motéis antigos, comércios fechados e ruas vazias mostram o lado decadente de Leonida.
É um lugar de pessoas que ficaram para trás e de negócios nada legítimos, bem diferente do brilho de Vice City.',
   'img/locais/port-gellhorn.jpg', 1),
  ('Ambrosia', 'Locais',
   'Região industrial e agrícola dominada por uma grande refinaria de açúcar e por gangues de motoqueiros.',
   'Ambrosia é uma região do interior de Leonida marcada pela indústria e pela agricultura. Uma grande refinaria de açúcar domina a paisagem e a economia local.
Além das fábricas, a área é território de gangues de motoqueiros, o que a torna um ponto de tensão no mapa.',
   'img/locais/ambrosia.jpg', 1),
  ('Mount Kalaga National Park', 'Locais',
   'Parque nacional com montanhas, florestas e trilhas, ideal para caça, off-road e aventura.',
   'O Mount Kalaga National Park é uma grande área natural no norte de Leonida, com montanhas, florestas, rios e estradas sinuosas.
É o lugar para explorar a natureza, fazer trilhas, caçar e dirigir fora de estrada, bem longe do asfalto das cidades.',
   'img/locais/mount-kalaga.jpg', 1),
  ('Grotti Cheetah', 'Veículos',
   'Esportivo clássico da série GTA, com visual inspirado nos superesportivos italianos dos anos 1980.',
   'O Cheetah é um dos carros mais tradicionais da série GTA. Fabricado pela Grotti, a marca de superesportivos italianos do universo do jogo, ele aparece aqui com pintura branca e faixas vermelhas.
O visual — faróis retangulares, entradas de ar laterais e linhas retas — remete aos esportivos dos anos 1980, combinando com o clima de Vice City.',
   'img/veiculos/grotti-cheetah.jpg', 1),
  ('Motocicleta Off-road', 'Veículos',
   'Moto trail de estilo retrô, pronta para estradas de terra e trilhas do interior de Leonida.',
   'Motocicleta de estilo scrambler/trail, com pneus para terra, banco longo e pintura verde-oliva. Faz parte dos veículos exibidos no material de divulgação ligados ao esconderijo (safehouse) dos personagens.
É uma opção ágil para atravessar trilhas, pântanos e estradas de terra, como as de Grassrivers e do Mount Kalaga.',
   'img/veiculos/motocicleta-trail.jpg', 1),
  ('Caiaque', 'Veículos',
   'Caiaque para explorar canais, rios e o litoral de Leonida de forma tranquila.',
   'O caiaque é um veículo aquático movido a remo, mostrado navegando em águas calmas ao pôr do sol, perto de casas à beira d''água.
É uma forma silenciosa e relaxante de explorar canais, rios e o litoral — algo que combina com a geografia cheia de água de Leonida.',
   'img/veiculos/caiaque.jpg', 1),
  ('Squalo', 'Veículos',
   'Lancha rápida e elegante, tradicional na série desde GTA: Vice City.',
   'A Squalo é uma lancha esportiva branca, rápida e elegante, ideal para os canais de Vice City e para o mar aberto das Leonida Keys.
É um veículo clássico da série: a Squalo já podia ser pilotada em GTA III e GTA: Vice City.',
   'img/veiculos/squalo.jpg', 1),
  ('Vapid Buggy', 'Veículos',
   'Carro antigo transformado em off-road, com suspensão elevada e pneus enormes para lama.',
   'Este Vapid foi transformado em um verdadeiro monstro off-road: suspensão elevada, pneus gigantes com cravos, para-choque reforçado e faróis auxiliares no teto.
É o tipo de veículo feito para o interior de Leonida, como pântanos, trilhas e estradas de terra.',
   'img/veiculos/vapid-buggy.jpg', 1),
  ('Vapid Ganado', 'Veículos',
   'Picape cupê de estilo retrô, amarela com faixas laranja, em versão customizada.',
   'A Vapid Ganado é uma picape cupê — metade carro, metade caminhonete — em estilo anos 1970, com pintura amarela, faixas laranja e capô com entrada de ar.
A versão mostrada é uma customização "retrô", pensada para chamar atenção nas avenidas à beira-mar de Leonida.',
   'img/veiculos/vapid-ganado.jpg', 1),
  ('Vapid Stanier Vintage', 'Veículos',
   'Sedã clássico dos anos 1950, amarelo e branco, cercado pelo neon de Vice City.',
   'O Vapid Stanier aparece aqui em uma versão vintage, com linhas dos anos 1950: cromados, pintura em dois tons (amarelo e branco) e faróis redondos.
O carro faz parte do material de divulgação do pacote "Vintage Vice City", que resgata a estética clássica da cidade.',
   'img/veiculos/vapid-stanier.jpg', 1),
  ('Visual Ultimate Edition', 'Vestuário',
   'Lucia e Jason com roupas exclusivas apresentadas na divulgação da Ultimate Edition.',
   'Nesta imagem de divulgação, Lucia e Jason aparecem com visuais exclusivos: Lucia com jaqueta de camurça marrom e óculos, e Jason com camisa estampada e óculos de lentes amarelas.
As roupas seguem o estilo tropical de Vice City e fazem parte do material da Ultimate Edition.',
   'img/vestuario/ultimate-edition.jpg', 1),
  ('Sara''s Salon', 'Vestuário',
   'Salão de beleza onde é possível personalizar o visual, das unhas ao estilo completo.',
   'O Sara''s Salon é um salão de beleza de Vice City mostrado no material de divulgação. Na imagem, uma cliente de óculos escuros e blusa estampada faz as unhas.
Salões e lojas permitem personalizar a aparência dos personagens, uma tradição da série desde GTA: San Andreas.',
   'img/vestuario/saras-salon.jpg', 1),
  ('Vice City Style — Camisa', 'Vestuário',
   'Camisa estampada com paisagem tropical, um clássico do estilo Vice City.',
   'Jason aparece de costas exibindo uma camisa de botões com estampa de paisagem tropical — mar, barco e flores — combinada com calça bege.
O visual resume o "Vice City Style": leve, colorido e perfeito para o calor de Leonida.',
   'img/vestuario/vice-city-style-camisa.jpg', 1),
  ('Vice City Style — Botas', 'Vestuário',
   'Botas de cano alto com estampa de zebra, parte do guarda-roupa ousado de Lucia.',
   'Lucia aparece à beira de uma piscina usando botas de salto e cano alto com estampa de zebra, combinadas com jaqueta marrom e óculos.
O look mostra o lado ousado e fashion do "Vice City Style".',
   'img/vestuario/vice-city-style-botas.jpg', 1),
  ('Vintage Vice City — Looks', 'Vestuário',
   'Looks exclusivos inspirados nas discotecas dos anos 1970 e 1980 da antiga Vice City.',
   'Um casal dança em uma discoteca iluminada em tons de roxo: ele de terno cinza e óculos, ela com vestido vermelho de paetês.
Os visuais fazem parte do pacote "Vintage Vice City", que homenageia a era de ouro das discotecas e o clima retrô da cidade.',
   'img/vestuario/vintage-looks.jpg', 1);
