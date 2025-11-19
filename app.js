const routes = {
  '/login': { templateId: 'login' },
  '/dashboard': { templateId: 'dashboard', init: updateDashboard },
}

let state =Object.freeze({
    account : null
})

function updateRoute(){
    const path =window.location.pathname //obtener ruta actual
    const route =routes[path]
     if(!route){
        return navigate('/dashboard')       //si no coincide la ruta
    }
    console.log(route)
    const template = document.getElementById(route.templateId)  //guardar plantilla en template
    const view =template.content.cloneNode(true) //clonar la plantilla
    const app = document.getElementById('app') //asignar parte visible a app
    app.innerHTML= ''                           //limpiar la parte visible
    app.appendChild(view)                       //agregar template a parte visible
    
    if (typeof route.init === 'function') {
    route.init();
}
}

function navigate(path){                            
    window.history.pushState({}, path, path)   
    updateRoute()
}

function onLinkClick(event){
    event.preventDefault()
    navigate(event.target.href)   //carga navigate en el link que tenga donde se hizo click
}


async function register(){
    const registerForm =document.getElementById('registerForm')
    const formData = new FormData (registerForm)
    const data = Object.fromEntries(formData)
    const jsonData = JSON.stringify(data)
    console.log(checkUser(jsonData))

    if(await checkUser(jsonData)==true){
        console.log('User already exists')
         updateElement("error-register", "El usuario ya existe")
    }else{
    const result = createAccount(jsonData);
    console.log('Account created!', result);
    updateState('account', await result)
    navigate('/dashboard');
    }
}

async function checkUser(account){
    const user = JSON.parse(account).user
    //check if account already exists
    const response = await fetch('http://localhost:5000/api/accounts/check/' + encodeURIComponent(user))
    const data = await response.json()
    console.log(data.exists)
    return !!data.exists
}

async function createAccount(account){
    
        try{
        const response = await fetch('http://localhost:5000/api/accounts',{
            method: 'POST',
            headers: { 'Content-Type': 'application/json'},
            body: account
        })
        return await response.json()
    } catch (error){
        console.error('createAccount error', error)
        return {error: error.message || 'Unknown error'}
        }
    }
    


async function login(){
    const loginForm =document.getElementById('login-form')
    const user = loginForm.username.value
    
    async function getUser(user){
       try{
        const response = await fetch('http://localhost:5000/api/accounts/' + encodeURIComponent(user));
        return await response.json()      
       } catch (error){
        return { error: error.message || 'Unknown error' };
    }
    }

       const data = await getUser(user)
        //comprobar si el user existe para mandar un mensaje
        if (data.error) {
        return updateElement('loginError', "el usuario no existe");
        }
        updateState('account', data)
        navigate('/dashboard');
    } 

    function logout(){
        updateState('account', null)
        navigate('/login')
    }

function updateElement(id, textOrNode) {
  const element = document.getElementById(id);
  element.textContent = ''; // Removes all children
  element.append(textOrNode);
}

function updateDashboard() {
  if (!state.account) {
    return logout()
  }

  updateElement('description', state.account.description);
  updateElement('balance', state.account.balance.toFixed(2));
  updateElement('currency', state.account.currency);

  const transactionsRows = document.createDocumentFragment();
  for (const transaction of state.account.transactions) {
      const transactionRow = createTransactionRow(transaction);
      transactionsRows.appendChild(transactionRow);
  }
  updateElement('transactions', transactionsRows);
}

function createTransactionRow(transaction) {
  const template = document.getElementById('transaction');
  const transactionRow = template.content.cloneNode(true);
  const tr = transactionRow.querySelector('tr');
  tr.children[0].textContent = transaction.date;
  tr.children[1].textContent = transaction.object;
  tr.children[2].textContent = transaction.amount.toFixed(2);
  return transactionRow;
}

function updateState(property, newData){
    state = Object.freeze({
        ...state,
        [property]: newData
    });
    localStorage.setItem(storageKey, JSON.stringify(state.account));
}

//formas de mantener los datos hasta logout
const storageKey = 'savedAccount'

function init() {
  const savedAccount = localStorage.getItem(storageKey);
  if (savedAccount) {
    updateState('account', JSON.parse(savedAccount));
  }

  // Our previous initialization code
  window.onpopstate = () => updateRoute();
  updateRoute();
}

init();
