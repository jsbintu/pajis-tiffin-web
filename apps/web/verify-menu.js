// Quick verification script to check menu emoji data
fetch('http://localhost:3001/api/menu?limit=5')
  .then(res => res.json())
  .then(data => {
    console.log('Menu API Response:');
    console.log(JSON.stringify(data, null, 2));
    console.log('\nFirst meal emoji check:');
    if (data.meals && data.meals[0]) {
      const meal = data.meals[0];
      console.log('Name:', meal.name);
      console.log('Emoji:', meal.emoji);
      console.log('ImageUrl:', meal.imageUrl);
    }
  })
  .catch(err => console.error('Error:', err));
