const bcrypt = require('bcryptjs');
const sequelize = require('../../src/config/database');
const { User, Type, Feature, Property, Lead, Schedule, Review } = require('../../src/models');

const seed = async () => {
  try {
    // Sincroniza o banco de dados (recria tabelas se necessário)
    await sequelize.sync({ force: true });
    console.log('✔ Banco de dados sincronizado e limpo.');

    // 1. Criar Usuários (Admin, Corretores e Clientes)
    const adminPasswordHash = bcrypt.hashSync('admin123', 10);
    const userPasswordHash = bcrypt.hashSync('cliente123', 10);

    const admin = await User.create({
      name: 'Administrador Geral',
      email: 'admin@loja.com',
      password_hash: adminPasswordHash,
      role: 'admin',
      phone: '(11) 99999-9999',
      avatar_url: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&h=150&fit=crop'
    });

    const broker1 = await User.create({
      name: 'Mariana Silva',
      email: 'mariana@loja.com',
      password_hash: adminPasswordHash,
      role: 'broker',
      phone: '(11) 98888-8888',
      avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&h=150&fit=crop'
    });

    const broker2 = await User.create({
      name: 'Carlos Henrique',
      email: 'carlos@loja.com',
      password_hash: adminPasswordHash,
      role: 'broker',
      phone: '(11) 97777-7777',
      avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&h=150&fit=crop'
    });

    const customer = await User.create({
      name: 'Devanir Oliveira',
      email: 'cliente@exemplo.com.br',
      password_hash: userPasswordHash,
      role: 'customer',
      phone: '(11) 96666-6666',
      avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop'
    });

    console.log('✔ Usuários criados.');

    // 2. Criar Tipos de Imóveis (Categories)
    const types = await Type.bulkCreate([
      { name: 'Apartamento', slug: 'apartamento' },
      { name: 'Casa de Condomínio', slug: 'casa-de-condominio' },
      { name: 'Cobertura', slug: 'cobertura' },
      { name: 'Sala Comercial', slug: 'sala-comercial' },
      { name: 'Terreno', slug: 'terreno' }
    ]);
    console.log('✔ Categorias/Tipos criados.');

    // Mapeamento fácil para IDs
    const aptoId = types[0].id;
    const casaId = types[1].id;
    const cobId = types[2].id;
    const comercialId = types[3].id;
    const terrenoId = types[4].id;

    // 3. Criar Facilidades (Features)
    const features = await Feature.bulkCreate([
      { name: 'Piscina', icon: 'pool' },
      { name: 'Academia', icon: 'fitness_center' },
      { name: 'Churrasqueira', icon: 'local_fire_department' },
      { name: 'Elevador', icon: 'elevator' },
      { name: 'Garagem Coberta', icon: 'directions_car' },
      { name: 'Portaria 24h', icon: 'security' },
      { name: 'Ar Condicionado', icon: 'ac_unit' },
      { name: 'Varanda Gourmet', icon: 'soup_kitchen' },
      { name: 'Mobiliado', icon: 'chair' },
      { name: 'Vista Livre', icon: 'landscape' }
    ]);
    console.log('✔ Facilidades criadas.');

    // 4. Criar 20 Imóveis
    const propertiesData = [
      // Apartamentos
      {
        title: 'Apartamento de Luxo nos Jardins',
        slug: 'apartamento-de-luxo-nos-jardins',
        description: 'Lindo apartamento de alto padrão totalmente reformado, com acabamentos em mármore italiano e projeto de iluminação assinado. Localizado em uma das ruas mais arborizadas e cobiçadas dos Jardins. Ampla sala integrada com a varanda, 3 suítes espaçosas e cozinha planejada de última geração. O condomínio oferece infraestrutura completa de lazer e segurança armada 24 horas.',
        intent: 'sale',
        price: 3450000.00,
        condo_fee: 2800.00,
        iptu: 850.00,
        area_useful: 180,
        area_total: 220,
        bedrooms: 3,
        bathrooms: 4,
        suites: 3,
        parking_spaces: 3,
        address_zip: '01415-000',
        address_street: 'Alameda Lorena',
        address_number: '1250',
        address_complement: 'Apto 142',
        address_neighborhood: 'Jardins',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: aptoId,
        broker_id: broker1.id,
        is_featured: true,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&fit=crop', 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&fit=crop'],
        meta_title: 'Apartamento de Luxo à Venda nos Jardins | Imobiliária Premium',
        meta_description: 'Compre este apartamento espetacular de 180m² com 3 suítes e 3 vagas na Alameda Lorena, Jardins. Lazer completo e segurança 24h. Agende uma visita.'
      },
      {
        title: 'Studio Moderno na Vila Madalena',
        slug: 'studio-moderno-na-vila-madalena',
        description: 'Perfeito para investidores ou jovens profissionais. Studio compacto com otimização inteligente de espaços na parte alta da Vila Madalena. Mobiliado sob medida por arquiteto renomado. Condomínio com conceito de coliving: piscina no rooftop, lavanderia compartilhada, academia equipada, bicicletário e coworking integrado de uso livre.',
        intent: 'sale',
        price: 520000.00,
        condo_fee: 450.00,
        iptu: 120.00,
        area_useful: 38,
        area_total: 50,
        bedrooms: 1,
        bathrooms: 1,
        suites: 0,
        parking_spaces: 1,
        address_zip: '05436-000',
        address_street: 'Rua Harmonia',
        address_number: '450',
        address_complement: 'Apto 65',
        address_neighborhood: 'Vila Madalena',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: aptoId,
        broker_id: broker2.id,
        is_featured: true,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1502672001070-7c6b59526e5b?w=800&fit=crop'],
        meta_title: 'Studio Mobiliado na Vila Madalena à Venda',
        meta_description: 'Oportunidade única de investimento na Vila Madalena! Studio moderno de 38m² com lazer no rooftop e coworking. Confira fotos e valores.'
      },
      {
        title: 'Apartamento Vista Mar em Copacabana',
        slug: 'apartamento-vista-mar-em-copacabana',
        description: 'Espetacular apartamento de frente para o mar na icônica Avenida Atlântica, em Copacabana. Janelas antirruído de grandes dimensões oferecendo uma vista panorâmica incrível da praia. 4 quartos amplos, salão para 3 ambientes, dependência completa de serviço. Prédio tradicional com portaria e monitoramento rigoroso de segurança.',
        intent: 'sale',
        price: 4900000.00,
        condo_fee: 3200.00,
        iptu: 1200.00,
        area_useful: 240,
        area_total: 260,
        bedrooms: 4,
        bathrooms: 3,
        suites: 2,
        parking_spaces: 1,
        address_zip: '22070-011',
        address_street: 'Avenida Atlântica',
        address_number: '3120',
        address_complement: 'Apto 801',
        address_neighborhood: 'Copacabana',
        address_city: 'Rio de Janeiro',
        address_state: 'RJ',
        type_id: aptoId,
        broker_id: broker1.id,
        is_featured: true,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&fit=crop'],
        meta_title: 'Apartamento Frente Mar Copacabana | Venda RJ',
        meta_description: 'Compre seu imóvel dos sonhos na Avenida Atlântica. Apartamento espaçoso de 240m², 4 quartos e vista deslumbrante de Copacabana.'
      },
      {
        title: 'Lindo Apartamento Familiar em Pinheiros',
        slug: 'lindo-apartamento-familiar-em-pinheiros',
        description: 'Excelente apartamento de 3 dormitórios, sendo 1 suíte, em rua tranquila e residencial de Pinheiros. Sala espaçosa com varanda aconchegante, armários embutidos de ótima qualidade nos quartos e cozinha americana. A apenas 5 minutos de caminhada da estação Fradique Coutinho do metrô. Região rica em comércio, escolas e restaurantes.',
        intent: 'rent',
        price: 5500.00,
        condo_fee: 980.00,
        iptu: 280.00,
        area_useful: 95,
        area_total: 120,
        bedrooms: 3,
        bathrooms: 2,
        suites: 1,
        parking_spaces: 2,
        address_zip: '05414-010',
        address_street: 'Rua Arthur de Azevedo',
        address_number: '880',
        address_complement: 'Apto 31',
        address_neighborhood: 'Pinheiros',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: aptoId,
        broker_id: broker2.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&fit=crop'],
        meta_title: 'Apartamento para Alugar em Pinheiros | 3 Quartos',
        meta_description: 'Aluguel de apartamento aconchegante de 95m² em Pinheiros. Próximo ao metrô Fradique Coutinho, 3 dormitórios (1 suíte) e 2 vagas.'
      },
      {
        title: 'Apartamento Compacto e Moderno no Itaim Bibi',
        slug: 'apartamento-compacto-e-moderno-no-itaim-bibi',
        description: 'Imóvel super moderno ideal para executivos, localizado no centro financeiro do Itaim Bibi. Cozinha integrada com eletrodomésticos embutidos, ar condicionado central, varanda fechada com vidro. Condomínio dispõe de piscina aquecida de raia, academia super moderna equipada, e serviços pay-per-use de arrumação e limpeza.',
        intent: 'rent',
        price: 6800.00,
        condo_fee: 1100.00,
        iptu: 350.00,
        area_useful: 55,
        area_total: 75,
        bedrooms: 1,
        bathrooms: 1,
        suites: 1,
        parking_spaces: 1,
        address_zip: '04531-010',
        address_street: 'Rua Bandeira Paulista',
        address_number: '320',
        address_complement: 'Apto 94',
        address_neighborhood: 'Itaim Bibi',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: aptoId,
        broker_id: broker1.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&fit=crop'],
        meta_title: 'Apartamento para Locação Itaim Bibi | 1 Suíte',
        meta_description: 'Alugue apartamento moderno de 55m² no Itaim Bibi. Totalmente equipado, lazer completo com piscina de raia e academia.'
      },

      // Casas de Condomínio
      {
        title: 'Mansão Contemporânea em Tamboré',
        slug: 'mansao-contemporanea-em-tambore',
        description: 'Arquitetura moderna de tirar o fôlego assinada por profissional premiado. Mansão espetacular com estrutura de aço e panos de vidro que trazem a natureza para dentro de casa. Pé-direito duplo imponente, 5 suítes master com closet e hidro, home theater de última geração, adega climatizada. Área de lazer espetacular com piscina de borda infinita integrada com o espaço gourmet completo, sauna úmida e deck em madeira de lei.',
        intent: 'sale',
        price: 9800000.00,
        condo_fee: 1950.00,
        iptu: 980.00,
        area_useful: 680,
        area_total: 1000,
        bedrooms: 5,
        bathrooms: 7,
        suites: 5,
        parking_spaces: 6,
        address_zip: '06543-000',
        address_street: 'Avenida Tamboré',
        address_number: '2100',
        address_complement: 'Casa 45',
        address_neighborhood: 'Tamboré',
        address_city: 'Santana de Parnaíba',
        address_state: 'SP',
        type_id: casaId,
        broker_id: broker1.id,
        is_featured: true,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&fit=crop', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&fit=crop'],
        meta_title: 'Mansão de Luxo em Tamboré à Venda | Alto Padrão',
        meta_description: 'Compre mansão contemporânea fantástica em Tamboré. 680m² de área construída, 5 suítes, piscina com borda infinita e área gourmet.'
      },
      {
        title: 'Casa de Condomínio Integrada à Natureza',
        slug: 'casa-de-condominio-integrada-a-natureza',
        description: 'Residência charmosa de estilo rústico-chic em condomínio fechado cercado de muito verde na Granja Viana. Estrutura em madeira de demolição, tijolos aparentes e amplos janelões que proporcionam excelente ventilação natural e luz natural. Amplo living com lareira central, varanda aconchegante com vista para a mata nativa, piscina aquecida por painéis solares e horta orgânica particular.',
        intent: 'sale',
        price: 1850000.00,
        condo_fee: 850.00,
        iptu: 380.00,
        area_useful: 320,
        area_total: 600,
        bedrooms: 4,
        bathrooms: 4,
        suites: 2,
        parking_spaces: 4,
        address_zip: '06709-015',
        address_street: 'Estrada da Aldeia',
        address_number: '120',
        address_complement: 'Casa 7',
        address_neighborhood: 'Granja Viana',
        address_city: 'Cotia',
        address_state: 'SP',
        type_id: casaId,
        broker_id: broker2.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800&fit=crop'],
        meta_title: 'Casa de Condomínio à Venda Granja Viana | Cotia',
        meta_description: 'Encontre sossego e segurança na Granja Viana nesta charmosa casa de 320m² integrada à natureza com 4 dormitórios e piscina aquecida.'
      },
      {
        title: 'Casa Duplex Moderna em Alphaville',
        slug: 'casa-duplex-moderna-em-alphaville',
        description: 'Casa duplex recém-construída em condomínio fechado de altíssimo padrão em Alphaville. Design minimalista com acabamento refinado de porcelanato e marcenaria de alto padrão inclusa. 4 suítes, sendo a master com closet espaçoso e banheira. Sala integrada com cozinha americana e varanda gourmet espaçosa com churrasqueira suspensa e piscina automatizada.',
        intent: 'sale',
        price: 4200000.00,
        condo_fee: 1200.00,
        iptu: 550.00,
        area_useful: 450,
        area_total: 520,
        bedrooms: 4,
        bathrooms: 5,
        suites: 4,
        parking_spaces: 4,
        address_zip: '06454-050',
        address_street: 'Avenida Sagitário',
        address_number: '500',
        address_complement: 'Residencial Alphaville 3',
        address_neighborhood: 'Alphaville',
        address_city: 'Barueri',
        address_state: 'SP',
        type_id: casaId,
        broker_id: broker1.id,
        is_featured: true,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&fit=crop'],
        meta_title: 'Casa Moderna à Venda em Alphaville | 4 Suítes',
        meta_description: 'Compre casa espetacular recém-construída em Alphaville. 450m² de área útil, acabamento premium, varanda gourmet e piscina.'
      },

      // Coberturas
      {
        title: 'Cobertura Triplex de Luxo nos Jardins',
        slug: 'cobertura-triplex-de-luxo-nos-jardins',
        description: 'Uma verdadeira mansão suspensa no coração dos Jardins. Cobertura triplex espetacular totalmente reformada por arquiteto internacional. Primeiro pavimento com salão social, sala de jantar, adega e 4 suítes. Segundo pavimento composto por área gourmet, home theater, e cozinha de apoio. Terceiro pavimento com terraço aberto contendo piscina privativa, deck de madeira e vista 360° de toda a cidade de São Paulo.',
        intent: 'sale',
        price: 12500000.00,
        condo_fee: 6500.00,
        iptu: 2100.00,
        area_useful: 520,
        area_total: 610,
        bedrooms: 4,
        bathrooms: 6,
        suites: 4,
        parking_spaces: 5,
        address_zip: '01419-002',
        address_street: 'Rua Bela Cintra',
        address_number: '2100',
        address_complement: 'Apto 250 (Cobertura)',
        address_neighborhood: 'Jardins',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: cobId,
        broker_id: broker2.id,
        is_featured: true,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&fit=crop'],
        meta_title: 'Cobertura Triplex de Luxo nos Jardins à Venda',
        meta_description: 'Viva com o máximo luxo e privacidade nesta cobertura triplex de 520m² nos Jardins. Piscina privativa, adega, vista 360° e 5 vagas.'
      },
      {
        title: 'Cobertura Duplex Charmosa em Moema',
        slug: 'cobertura-duplex-charmosa-em-moema',
        description: 'Excelente cobertura duplex reformada na parte nobre de Moema Pássaros (fora da rota de aviões). Amplo terraço ensolarado com churrasqueira a carvão e jacuzzi particular instalada. 3 dormitórios, sendo 2 suítes aconchegantes. Cozinha gourmet moderna integrada e marcenaria sob medida em todo o imóvel. Prédio com lazer completo incluindo quadra de tênis.',
        intent: 'sale',
        price: 2600000.00,
        condo_fee: 1800.00,
        iptu: 620.00,
        area_useful: 198,
        area_total: 240,
        bedrooms: 3,
        bathrooms: 4,
        suites: 2,
        parking_spaces: 3,
        address_zip: '04522-010',
        address_street: 'Rua Gaivota',
        address_number: '650',
        address_complement: 'Apto 181 (Cobertura)',
        address_neighborhood: 'Moema',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: cobId,
        broker_id: broker1.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&fit=crop'],
        meta_title: 'Cobertura Duplex em Moema Pássaros à Venda',
        meta_description: 'Cobertura duplex de 198m² à venda em Moema. 3 dormitórios (2 suítes), jacuzzi privativa, churrasqueira e 3 vagas na garagem.'
      },

      // Salas Comerciais
      {
        title: 'Laje Corporativa na Faria Lima',
        slug: 'laje-corporativa-na-faria-lima',
        description: 'Imponência e localização estratégica para sua empresa. Laje corporativa completa de 650m² em edifício Triple A na Avenida Brigadeiro Faria Lima. Andar alto, piso elevado instalado, forro modular termoacústico, sistema de ar condicionado central do edifício VRF. 15 vagas de garagem privativas, estacionamento rotativo para clientes com manobrista e portaria com controle biométrico.',
        intent: 'rent',
        price: 95000.00,
        condo_fee: 14500.00,
        iptu: 4800.00,
        area_useful: 650,
        area_total: 780,
        bedrooms: 0,
        bathrooms: 6,
        suites: 0,
        parking_spaces: 15,
        address_zip: '01452-000',
        address_street: 'Avenida Brigadeiro Faria Lima',
        address_number: '1800',
        address_complement: '14º Andar Inteiro',
        address_neighborhood: 'Pinheiros',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: comercialId,
        broker_id: broker2.id,
        is_featured: true,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&fit=crop'],
        meta_title: 'Laje Corporativa para Alugar na Faria Lima | Comercial',
        meta_description: 'Aluguel comercial premium na Faria Lima. Laje corporativa Triple A de 650m² com piso elevado, ar central e 15 vagas.'
      },
      {
        title: 'Sala Comercial Moderna na Berrini',
        slug: 'sala-comercial-moderna-na-berrini',
        description: 'Sala comercial de alto padrão com divisórias de vidro acústico em andar intermediário no coração corporativo da Berrini. Totalmente mobiliada com mesas de trabalho, cadeiras ergonômicas e sala de reunião privativa com TV instalada. Copa equipada com frigobar e micro-ondas. Edifício com controle eletrônico de acesso e gerador para áreas privativas.',
        intent: 'rent',
        price: 4500.00,
        condo_fee: 950.00,
        iptu: 300.00,
        area_useful: 60,
        area_total: 80,
        bedrooms: 0,
        bathrooms: 2,
        suites: 0,
        parking_spaces: 2,
        address_zip: '04571-010',
        address_street: 'Avenida Engenheiro Luís Carlos Berrini',
        address_number: '1050',
        address_complement: 'Sala 82',
        address_neighborhood: 'Cidade Monções',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: comercialId,
        broker_id: broker1.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=800&fit=crop'],
        meta_title: 'Aluguel de Sala Comercial Mobiliada na Berrini',
        meta_description: 'Alugue sala comercial de 60m² na Av. Berrini. Totalmente mobiliada e pronta para o trabalho, com sala de reunião e 2 vagas.'
      },

      // Terrenos
      {
        title: 'Terreno Plano em Condomínio Fechado',
        slug: 'terreno-plano-em-condominio-fechado',
        description: 'Terreno residencial espetacular e totalmente plano de 600m² em um dos melhores condomínios fechados da região. Excelente incidência solar e localizado em alameda tranquila de pouco trânsito. Infraestrutura urbana completa (água, luz, esgoto, internet fibra óptica subterrânea). O condomínio conta com clube completo com quadra de tênis de saibro, piscina e portaria blindada.',
        intent: 'sale',
        price: 750000.00,
        condo_fee: 680.00,
        iptu: 210.00,
        area_useful: 600,
        area_total: 600,
        bedrooms: 0,
        bathrooms: 0,
        suites: 0,
        parking_spaces: 0,
        address_zip: '18052-280',
        address_street: 'Avenida Gisele Constantino',
        address_number: '1850',
        address_complement: 'Lote Q12',
        address_neighborhood: 'Parque Campolim',
        address_city: 'Sorocaba',
        address_state: 'SP',
        type_id: terrenoId,
        broker_id: broker2.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&fit=crop'],
        meta_title: 'Terreno de 600m² em Condomínio Fechado Venda',
        meta_description: 'Compre lote/terreno residencial plano em Sorocaba. Lote de 600m² pronto para construir com clube particular no condomínio.'
      },
      {
        title: 'Terreno Industrial Grande em Guarulhos',
        slug: 'terreno-industrial-grande-em-guarulhos',
        description: 'Excelente área industrial com 5.000m² de zoneamento ZUP 1 (Zona de Uso Predominantemente Industrial). Terreno plano de terraplanagem simplificada, com excelente testada principal de 80 metros. Fácil acesso de caminhões e carretas de grande porte a apenas 2km da Rodovia Presidente Dutra. Excelente oportunidade para transportadoras ou galpões logísticos.',
        intent: 'sale',
        price: 6800000.00,
        condo_fee: 0.00,
        iptu: 1800.00,
        area_useful: 5000,
        area_total: 5000,
        bedrooms: 0,
        bathrooms: 0,
        suites: 0,
        parking_spaces: 0,
        address_zip: '07250-000',
        address_street: 'Avenida Juscelino Kubitschek de Oliveira',
        address_number: '4200',
        address_complement: 'Gleba A',
        address_neighborhood: 'Pimentas',
        address_city: 'Guarulhos',
        address_state: 'SP',
        type_id: terrenoId,
        broker_id: broker1.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800&fit=crop'],
        meta_title: 'Terreno Industrial ZUP 1 à Venda em Guarulhos',
        meta_description: 'Compre terreno de 5.000m² em Guarulhos para indústrias ou logística. Zoneamento industrial ZUP 1, acesso fácil à Rodovia Dutra.'
      }
    ];

    // Adicionando mais alguns registros para bater o total de 20 imóveis
    for (let i = 1; i <= 6; i++) {
      const typeId = i % 2 === 0 ? aptoId : casaId;
      const intent = i % 3 === 0 ? 'rent' : 'sale';
      const price = intent === 'rent' ? 2500 + i * 500 : 350000 + i * 80000;
      
      propertiesData.push({
        title: `Imóvel Residencial de Teste Nº ${i}`,
        slug: `imovel-residencial-de-teste-no-${i}`,
        description: `Esta é uma descrição de teste para o imóvel de número ${i}. Excelente oportunidade residencial com ótimo custo-benefício. Conta com iluminação natural abundante, armários embutidos básicos e piso cerâmico em todas as dependências. Próximo de comércio local variado, transporte público coletivo e vias expressas da região metropolitana.`,
        intent: intent,
        price: price,
        condo_fee: intent === 'rent' ? 400 + i * 50 : 250 + i * 20,
        iptu: 100 + i * 10,
        area_useful: 60 + i * 15,
        area_total: 80 + i * 20,
        bedrooms: 2 + (i % 2),
        bathrooms: 1 + (i % 2),
        suites: i % 2 === 0 ? 1 : 0,
        parking_spaces: 1 + (i % 3),
        address_zip: '01001-000',
        address_street: 'Praça da Sé',
        address_number: `${100 + i}`,
        address_complement: `Apto ${i * 10}`,
        address_neighborhood: 'Sé',
        address_city: 'São Paulo',
        address_state: 'SP',
        type_id: typeId,
        broker_id: broker2.id,
        is_featured: false,
        is_active: true,
        status: 'available',
        images: ['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&fit=crop'],
        meta_title: `Imóvel Residencial de Teste Nº ${i} | Portal`,
        meta_description: `Confira fotos e detalhes deste imóvel de teste nº ${i} disponível para ${intent === 'rent' ? 'locação' : 'venda'} com preço incrível.`
      });
    }

    const createdProperties = [];
    for (const prop of propertiesData) {
      const p = await Property.create(prop);
      createdProperties.push(p);
    }
    console.log('✔ 20 Imóveis criados.');

    // 5. Associar facilidades aos imóveis (M-N)
    // Para simplificar, associa facilidades aleatórias a cada imóvel
    for (const property of createdProperties) {
      // Sorteia entre 3 e 6 facilidades
      const count = Math.floor(Math.random() * 4) + 3;
      const shuffled = [...features].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, count);
      await property.addFeatures(selected);
    }
    console.log('✔ Associação de facilidades concluída.');

    // 6. Criar Avaliações (Reviews) de Clientes para os Corretores
    await Review.create({
      broker_id: broker1.id,
      user_id: customer.id,
      rating: 5,
      comment: 'A corretora Mariana foi extremamente atenciosa em todo o processo de negociação do meu imóvel. Demonstrou profundo conhecimento técnico e me deu suporte excelente!'
    });

    await Review.create({
      broker_id: broker2.id,
      user_id: customer.id,
      rating: 4,
      comment: 'Carlos é um profissional pontual e muito transparente. Consegui realizar a simulação do financiamento e agendar a visita rapidamente.'
    });

    console.log('✔ Avaliações criadas.');

    // 7. Criar Leads Fictícios (Contatos e Propostas)
    await Lead.create({
      property_id: createdProperties[0].id,
      name: 'Renata Souza',
      email: 'renata@exemplo.com',
      phone: '(11) 95555-5555',
      message: 'Olá, gostaria de saber se o apartamento nos Jardins aceita permuta de menor valor por um imóvel comercial na Zona Sul.',
      type: 'contact',
      status: 'new'
    });

    await Lead.create({
      property_id: createdProperties[5].id,
      name: 'Roberto Alencar',
      email: 'roberto.alencar@exemplo.com',
      phone: '(11) 94444-4444',
      message: 'Estou enviando a proposta formal de compra para a Mansão em Tamboré. Condição de pagamento: 50% de sinal via PIX e saldo financiado via banco Itaú.',
      type: 'proposal',
      value_proposal: 9200000.00,
      status: 'in_progress'
    });

    // 8. Criar Agendamento de Visita Fictício
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 2);
    const dateString = tomorrow.toISOString().split('T')[0];

    await Schedule.create({
      property_id: createdProperties[1].id,
      user_id: customer.id,
      name: 'Devanir Oliveira',
      email: 'cliente@exemplo.com.br',
      phone: '(11) 96666-6666',
      appointment_date: dateString,
      appointment_time: '14:30',
      status: 'pending'
    });

    console.log('✔ Leads e agendamentos iniciais gerados.');
    console.log('⭐ Semeadura do banco de dados concluída com sucesso!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Erro durante a semeadura do banco de dados:', error);
    process.exit(1);
  }
};

seed();
